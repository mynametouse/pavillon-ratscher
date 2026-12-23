# natur-laden: where the time of the start goes, and whether it got shorter (docs/features/natur-laden.md).
#   python3 viz3/test/natur_laden.py <port> [profil|vergleich|start]      (several with commas; default start)
# start      one load like on the website (garden of today at its real place, images instead of KTX2): the sums of LADEZEIT, the files, no errors
# profil     the same load on a readable build (not minified, into dist_klar) under Chrome's CPU profiler: self time per module and function,
#            for each section of the start on its own; everything into out/natur_laden/
# vergleich  the commit in viz3/extra/natur-laden/basis.txt built beside this one, both loaded in turns on the same machine, once as fast as it
#            goes and once with a home line and a slower processor (CDP): median per section, before and after
import sys, os, json, time, re, subprocess, collections, statistics, socket
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import lib
port = int(sys.argv[1]); WAS = (sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else 'start').split(',')
ck = lib.Checks('natur_laden'); OUT = lib.out('natur_laden'); ROOT = lib.ROOT; V3 = os.path.join(ROOT, 'viz3')
WEB = '?bauphase=0&lage=echt&tex2=0&vorladen=1'   # what the website does (localhost has other defaults: finished pavilion, drawn place, KTX2, no files fetched ahead)

PARALLEL = """(() => { const P = WebGL2RenderingContext.prototype, ge = P.getExtension, gp = P.getProgramParameter, lp = P.linkProgram, T = new WeakMap(); let n = 0;
  P.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91B1 } : ge.call(this, n); };
  P.linkProgram = function (p) { T.set(p, performance.now() + (n++ < 40 ? 15 : 60)); return lp.call(this, p); };
  P.getProgramParameter = function (p, k) { return k === 0x91B1 ? performance.now() > (T.get(p) || 0) : gp.call(this, p, k); }; })()"""

# when the garden is really on the screen: „open“ only says that the loading screen went – the graphics may still work on the first picture for seconds.
# Three pictures after it opened everything drawn so far is waited for (reading one pixel waits); the same for a build before and after
BILD = """(() => { let n = 0; const f = () => { try { if (window.GAME && GAME.loaded && GAME.loaded() && ++n > 3) { const gl = GAME.R.getContext(), fb = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING);
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, fb); window.__BILD = performance.now(); return; } } catch (e) {} requestAnimationFrame(f); };
  requestAnimationFrame(f); })()"""

def warte(p):
    for _ in range(100):
        with socket.socket() as s:
            s.settimeout(1)
            if s.connect_ex(('127.0.0.1', p)) == 0: return True
        time.sleep(0.2)
    return False

def server(p, d):
    q = subprocess.Popen([sys.executable, os.path.join(ROOT, 'tools', 'csp', 'cspserve.py'), str(p), d], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    warte(p); return q

def dist_daneben(ziel, aus=os.path.join(V3, 'dist')):
    """A dist folder that borrows every asset of the real one and gets its own page."""
    os.makedirs(ziel, exist_ok=True)
    for f in os.listdir(aus):
        if f in ('app.js', 'index.html', 'pavillon-ratscher.html') or re.match(r'(app|teil)[-.].*js$', f): continue
        if not os.path.lexists(os.path.join(ziel, f)): os.symlink(os.path.realpath(os.path.join(aus, f)), os.path.join(ziel, f))

# pictures unpacked beside the page (boot/laden_bilder.js) against the browser's own way: the same pixels on the graphics card, also with holes
PIXEL = r"""async () => { const R = GAME.R, gl = R.getContext(), out = [];
  const files = [...new Set(performance.getEntriesByType('resource').map(e => new URL(e.name).pathname.slice(1)))].filter(f => /^(tex|tree|bewuchs)\/[^/]+\.(webp|png|jpg)$/.test(f));
  const L = [...files.filter(f => f.startsWith('tex/')).slice(0, 4), ...files.filter(f => !f.startsWith('tex/') && /png|webp/.test(f)).slice(0, 5)];
  const lies = (t, w, h) => { const fb = gl.createFramebuffer(), px = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, R.properties.get(t).__webglTexture, 0); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); R.resetState(); return px; };
  for (const f of L) for (const [srgb, flip] of [[true, true], [false, true], [false, false]]) {
    const mk = im => { const t = new THREE.Texture(im); t.flipY = flip; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
    const im = new Image(); im.src = f; await im.decode(); const a = mk(im), b = mk(im), n0 = LADEBILDER.S.n; R.initTexture(a); await LADEBILDER.reihe([b])(0, () => R.initTexture(b));
    const w = im.naturalWidth, h = im.naturalHeight, x = lies(a, w, h), y = lies(b, w, h); let m = 0, z = 0; for (let i = 0; i < x.length; i++) { const d = Math.abs(x[i] - y[i]); if (d > m) m = d; if (x[i]) z++; }
    out.push([f, srgb, flip, m, z > 0, LADEBILDER.S.n - n0, b.image === im]); a.dispose(); b.dispose(); }
  return JSON.stringify(out); }"""

def ladebilder(pg):
    """What one sees while the garden loads: a look at the screen in every section (picture out/natur_laden/lade_*.jpg, optional – Actions sometimes
    holds a screenshot back), once with the log opened by its button; returns what stood there."""
    o = {}; t0 = time.time()
    SEH = """() => { const e = document.getElementById('ladebild'), b = document.getElementById('lb-bar'), i = document.getElementById('loadinfo'), s = document.getElementById('lb-satz'), m = document.querySelector('#ladebild img');
      const st = e && getComputedStyle(e); return { da: !!e, an: !!e && !e.hidden && st.display !== 'none' && +st.opacity > 0.9, bild: !!m && m.naturalWidth > 0, balken: b ? +new DOMMatrix(getComputedStyle(b).transform).a.toFixed(3) : -1,
        satz: s ? [...s.children].filter(x => x.className === 'an' || !s.classList.contains('js')).map(x => x.textContent).join(' / ') : '', prot: !!i && i.offsetParent !== null && getComputedStyle(i).visibility !== 'hidden' && i.offsetHeight > 0,
        name: window.LADEZEIT ? (LADEZEIT.S.abschnitt.slice(-1)[0] || [''])[0] : '', offen: !!(window.GAME && GAME.loaded && GAME.loaded()) }; }"""
    def bild(n):
        try: pg.screenshot(path=os.path.join(OUT, f'lade_{n}.jpg'), type='jpeg', quality=72, timeout=15000)
        except Exception as e: print('note no picture', n, repr(e)[:100], flush=True)
    while time.time() - t0 < 900:
        d = pg.evaluate(SEH)
        if d['offen']: break
        if not d['da']: pg.wait_for_timeout(100); continue
        n = d['name'] or 'anfang'
        if n not in o:
            o[n] = d; bild(n.replace(' ', '_'))
            if n == 'Shader':
                try: pg.click('#lb-prot', timeout=20000); o['protokoll auf'] = pg.evaluate(SEH); bild('protokoll'); pg.click('#lb-prot', timeout=20000); o['protokoll zu'] = pg.evaluate(SEH)
                except Exception as e: print('note button', repr(e)[:160], flush=True)
        pg.wait_for_timeout(250)
    return o

def lade(p, query=WEB, bremse=None, prof=False, tier=None, warm=False, nach=0, dann=None, dabei=None, init=None):
    """One load to the end; returns the sections (s), LADEZEIT's numbers when the build has them, the files, errors, the CPU profile."""
    with lib.browser() as b:
        errs = []; pg = lib.page(b, 1280, 631, errs, tier=tier)
        pg.add_init_script("try { performance.setResourceTimingBufferSize(4000); window.__LT = []; new PerformanceObserver(l => { for (const e of l.getEntries()) __LT.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}")
        if init: pg.add_init_script(init)
        pg.add_init_script(BILD)
        cdp = pg.context.new_cdp_session(pg)
        if warm:   # a second visit: the files come from the browser's own store
            pg.goto(f'http://localhost:{p}/index.html{query}', timeout=300000, wait_until='domcontentloaded')
            pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=900000, polling=1000); pg.goto('about:blank')
        if bremse:
            cdp.send('Network.enable'); cdp.send('Network.emulateNetworkConditions', {'offline': False, 'latency': bremse['ms'], 'downloadThroughput': bremse['mbit'] * 1e6 / 8, 'uploadThroughput': 1e6})
            cdp.send('Emulation.setCPUThrottlingRate', {'rate': bremse['cpu']})
        if prof:
            cdp.send('Performance.enable'); cdp.send('Profiler.enable'); cdp.send('Profiler.setSamplingInterval', {'interval': 1000}); cdp.send('Profiler.start')
        t0 = time.time(); pg.goto(f'http://localhost:{p}/index.html{query}', timeout=600000, wait_until='commit')
        fertig = True; da = dabei(pg) if dabei else None
        try: pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=1200000, polling=500)
        except Exception as e: fertig = False; errs.append('PAGEERR not loaded: ' + str(e)[:200])
        try: bild = pg.wait_for_function("window.__BILD", timeout=240000, polling=200).json_value() / 1000 if fertig else 0
        except Exception as e: bild = 0; errs.append('PAGEERR no picture: ' + str(e)[:200])
        wand = time.time() - t0; r = {'wand': round(wand, 1), 'fertig': fertig, 'dabei': da, 'bild': round(bild, 1)}
        if prof:
            r['profil'] = cdp.send('Profiler.stop')['profile']
            m = {x['name']: x['value'] for x in cdp.send('Performance.getMetrics')['metrics']}; r['nav'] = m.get('NavigationStart')
        if bremse: cdp.send('Emulation.setCPUThrottlingRate', {'rate': 1})
        r['log'] = json.loads(pg.evaluate("JSON.stringify({ t0: LOADLOG.t0, steps: LOADLOG.steps, errs: LOADLOG.errs })"))
        r['lz'] = json.loads(pg.evaluate("JSON.stringify(window.LADEZEIT ? { w: LADEZEIT.werte(700), z: LADEZEIT.zeilen(14), a: LADEZEIT.S.abschnitt, e: LADEZEIT.S.ende } : null)"))
        r['files'] = json.loads(pg.evaluate("""JSON.stringify(performance.getEntriesByType('resource').map(e => [e.name.replace(/^https?:\\/\\/[^/]+\\//, ''), Math.round(e.startTime), Math.round(e.responseEnd),
          e.encodedBodySize, e.decodedBodySize, e.initiatorType]))"""))
        r['info'] = json.loads(pg.evaluate("""JSON.stringify({ prog: GAME.R.info.programs.length, tex: GAME.R.info.memory.textures, geo: GAME.R.info.memory.geometries, prep: GAME.RENDER.prepMs, tier: GAME.RENDER.tier,
          mem: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0, meshes: (() => { let n = 0; GAME.scene.traverse(o => { if (o.isMesh) n++; }); return n; })() })"""))
        # the first seconds of the open page: how long it was busy at a stretch (what was put off must not make it stutter now)
        if nach:
            pg.wait_for_timeout(nach * 1000); a = (r['log']['t0'] + [t for t, x in r['log']['steps'] if x == 'fertig'][0]) if fertig else 0
            lt = [d for t, d in json.loads(pg.evaluate("JSON.stringify(window.__LT)")) if a < t < a + nach * 1000]
            r['danach'] = {'n': len(lt), 'ms': sum(lt), 'max': max(lt or [0]), 'prog': pg.evaluate("GAME.R.info.programs.length")}
        if dann: r['dann'] = dann(pg)
        r['errs'] = [e for e in errs if 'Texture marked' not in e]
    return r

ORTE = [('eingang', 4.2, 30.5, 0.2, 190, -4), ('garage', 6.5, 9.5, 0.1, 215, -5), ('wiese', -6.0, -12.0, 0.1, 40, -4), ('oben', None, 0, 0, 0, 0)]
def bilder(name):
    """Four views with the world stopped, as data URLs (and as files to look at) – the build before and after must show the same garden."""
    def f(pg):
        pg.evaluate("window.FREEZE = true"); o = {}
        for n, x, y, z, yaw, pitch in ORTE:
            pg.evaluate("GAME.go('modell')" if x is None else f"GAME.view({x}, {y}, {z} + 1.62, {yaw}, {pitch}, 60)")
            u = pg.evaluate("(() => { GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.9); })()"); o[n] = u
            import base64; open(os.path.join(OUT, f'{n}_{name}.jpg'), 'wb').write(base64.b64decode(u.split(',')[1]))
        return o
    return f
def abweichung(a, b):
    """mean difference of two pictures (0–255), worked out by a blank page"""
    with lib.browser() as br:
        pg = br.new_page(); pg.goto('about:blank')
        return pg.evaluate("""async ([a, b]) => { const g = async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = 320; c.height = 158; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 320, 158); return x.getImageData(0, 0, 320, 158).data; };
          const x = await g(a), y = await g(b); let s = 0; for (let i = 0; i < x.length; i++) s += Math.abs(x[i] - y[i]); return s / x.length / 0.75; }""", [a, b])

# the sections out of the load log's steps – the same for a build with and without LADEZEIT (seconds since the page was asked for)
ARTEN = [('Dateien', r'^Dateien|^Modell wird geladen'), ('Aufbau', r'^Aufbau 1/'), ('Shader', r'Shader'), ('Texturen', r'Texturen \d+ von'), ('erstes Bild', r'erstes Bild'), ('fertig', r'^fertig')]
def abschnitte(r):
    t0 = r['log']['t0']; seen = {}
    for t, x in r['log']['steps']:
        for n, p in ARTEN:
            if n not in seen and re.search(p, x): seen[n] = (t0 + t) / 1000
    o = {'Seite und Code': t0 / 1000}; k = [('Module und Dateien', t0 / 1000)] + [(n, seen[n]) for n, _ in ARTEN[1:] if n in seen]
    for i in range(len(k) - 1): o[k[i][0]] = k[i + 1][1] - k[i][1]
    o['gesamt'] = seen.get('fertig', r['wand']); o['Bild steht'] = r.get('bild') or o['gesamt']; return {a: round(b, 1) for a, b in o.items()}

def grafik(r):
    """what the log says about the first pictures: the page's part, the graphics' part"""
    return ' · '.join(x for _, x in r['log']['steps'] if x.startswith(('erstes Bild:', 'Bild in Bewegung:', 'Vorlauf')))

def dateien(r, bis=None):
    g = collections.defaultdict(lambda: [0, 0, 0, 0])
    for n, a, e, enc, dec, art in r['files']:
        if bis and a > bis: continue
        k = '/'.join(n.split('?')[0].split('/')[:-1]) or n.split('?')[0]; x = g[k]; x[0] += 1; x[1] += enc / 1e6; x[2] += dec / 1e6; x[3] = max(x[3], e)
    return g

def zeige_dateien(r, bis=None):
    g = dateien(r, bis); print(f"== files: {sum(x[0] for x in g.values())}, {sum(x[1] for x in g.values()):.1f} MB on the wire ({sum(x[2] for x in g.values()):.1f} MB unpacked)")
    for k, x in sorted(g.items(), key=lambda q: -q[1][1])[:40]: print(f"   {x[1]:7.2f} MB {x[0]:4d}  last at {x[3] / 1000:5.1f} s  {k}")

def profil_auswerten(r, seite):
    """self time per module and per function, for each section of the start; modules by the line comments esbuild leaves in a readable build"""
    zeilen = open(seite, encoding='utf-8').read().split('\n'); anf = []
    for i, z in enumerate(zeilen):
        m = re.match(r'^// ((?:src|node_modules|\.\./|\.pav)[^ ]*)$', z)
        if m: anf.append((i, m.group(1).replace('node_modules/', '')))
    import bisect
    ST = [a for a, _ in anf]
    def modul(cf):
        if not cf['url'] or 'index.html' not in cf['url']: return '(' + (cf['url'].split('/')[-1][:30] or 'browser') + ')'
        i = bisect.bisect_right(ST, cf['lineNumber']) - 1
        return anf[i][1] if i >= 0 else '(page)'
    P = r['profil']; nodes = {n['id']: n for n in P['nodes']}; eltern = {}
    for n in P['nodes']:
        for c in n.get('children', []): eltern[c] = n['id']
    # sections in the profile's clock (microseconds; NavigationStart in seconds of the same clock)
    nav = r['nav'] * 1e6; A = [(n, nav + t * 1000) for n, t in r['lz']['a']]; ende = nav + r['lz']['e'] * 1000
    def abschnitt(t):
        x = 'vorher'
        for n, a in A:
            if t >= a: x = n
        return x if t <= ende else 'danach'
    stapel = {}
    def kette(i):   # which modules are on the stack of a node, outermost first
        if i in stapel: return stapel[i]
        p = eltern.get(i); k = (kette(p) if p else ()); m = modul(nodes[i]['callFrame'])
        if m.startswith('src/') and m not in k: k = k + (m,)
        stapel[i] = k; return k
    sys.setrecursionlimit(20000)
    selbst = collections.defaultdict(collections.Counter); fn = collections.defaultdict(collections.Counter); gesamt = collections.defaultdict(collections.Counter); summe = collections.Counter()
    wer = collections.defaultdict(collections.Counter)
    t = P['startTime']; dt = P['timeDeltas']
    for i, sid in enumerate(P['samples']):
        t += dt[i]; d = (dt[i + 1] if i + 1 < len(dt) else 0) / 1000.0; n = nodes[sid]; cf = n['callFrame']; a = abschnitt(t); m = modul(cf)
        name = cf['functionName'] or '(anonymous)'
        summe[a] += 0 if name == '(idle)' else d
        if name == '(idle)': summe[a + ' leer'] += d; continue
        for s in (a, 'alles'):
            selbst[s][m] += d; fn[s][(name, m, cf['lineNumber'] + 1)] += d
            for k in kette(sid): gesamt[s][k] += d
        # what the browser does on behalf of a module: the native call and the innermost module above it
        if not m.startswith('src/'):
            k = kette(sid)
            if k: wer['alles'][(name if not m.startswith('three') else m.split('/')[-1] + ' ' + name, k[-1])] += d
    print('\n== CPU: seconds of work (and waiting) per section')
    for n, _ in [('vorher', 0)] + A + [('danach', 0)]: print(f"   {n:20s} {summe[n] / 1000:6.1f} s work  {summe[n + ' leer'] / 1000:6.1f} s idle")
    for s in ['alles'] + [n for n, _ in A]:
        print(f'\n== {s}: modules, time with everything they call (ms)')
        for k, v in gesamt[s].most_common(45 if s in ('alles', 'Module', 'Dateien', 'Aufbau') else 15):
            if v >= 15: print(f'{v:9.0f}  {k}')
        print(f'-- {s}: functions, self time (ms)')
        for (n, m, z), v in fn[s].most_common(45 if s in ('alles', 'Module', 'Dateien', 'Aufbau') else 15):
            if v >= 15: print(f'{v:9.0f}  {n[:46]:46s} {m}:{z}')
    print('\n== native and library calls on behalf of a module (ms)')
    for (n, m), v in wer['alles'].most_common(70): print(f'{v:9.0f}  {n[:46]:46s} {m}')

if 'start' in WAS:
    r = lade(port, nach=12, dabei=ladebilder, dann=lambda pg: {'zu': json.loads(pg.evaluate("JSON.stringify({ d: getComputedStyle(document.getElementById('ladebild')).display, i: (document.getElementById('loadinfo') || {}).offsetHeight || 0, v: window.PAV_VORGELADEN || 0 })")), 'pixel': json.loads(pg.evaluate(PIXEL)), 'sh': json.loads(pg.evaluate("JSON.stringify(LADESHADER.S)")), 'b': bilder('start')(pg), 'bi': json.loads(pg.evaluate("JSON.stringify(LADEBILDER.S)")), 'boden': json.loads(pg.evaluate("JSON.stringify(BODENECHT.jetzt())"))}); json.dump({k: ({x: y for x, y in v.items() if x != 'b'} if k == 'dann' else v) for k, v in r.items() if k != 'profil'}, open(os.path.join(OUT, 'start.json'), 'w'))
    print('\n'.join(r['lz']['z']) if r['lz'] else 'no LADEZEIT'); print(abschnitte(r), r['info']); zeige_dateien(r, r['lz'] and r['lz']['e'])
    ck('the start says where its time went', r['lz'] and len(r['lz']['w']['module']) > 400 and len(r['lz']['w']['bau']) > 30 and any(a['name'] == 'Dateien' for a in r['lz']['w']['abschnitte']), f"{len(r['lz']['w']['module'])} modules, {len(r['lz']['w']['bau'])} callbacks")
    ck('the page opens', r['fertig'], f"{r['wand']} s"); d = r['dann']; print('then', r['danach'], {k: v for k, v in d.items() if k not in ('pixel', 'b')})
    # the calm loading screen: a picture, a bar that only grows, a German sentence, the log behind its button – and gone when the garden is there
    q = r['dabei']; w = [q[n] for n in q if not n.startswith('protokoll')]; bk = [x['balken'] for x in w]
    print('loading screen', json.dumps(q, ensure_ascii=False))
    ck('while it loads: a picture of the garden, a bar that grows, a sentence', len(w) >= 3 and all(x['an'] and x['satz'] for x in w) and any(x['bild'] for x in w) and all(b >= a - 0.002 for a, b in zip(bk, bk[1:])) and bk[-1] > 0.3, str([(x['name'], x['satz'], x['balken']) for x in w]))
    ck('the log only behind its button', not any(x['prot'] for x in w) and ('protokoll auf' not in q or (q['protokoll auf']['prot'] and not q['protokoll zu']['prot'])), str({n: x['prot'] for n, x in q.items()}))
    ck('… and all of it gone when the garden is there', d['zu']['d'] == 'none' and not d['zu']['i'], str(d['zu']))
    ck('the pictures of the start sent for while the code runs', d['zu']['v'] > 100, str(d['zu']['v']))
    ck('pictures unpacked beside the page: the same pixels', len(d['pixel']) >= 9 and all(m <= 1 and z and n == 1 and i for _, _, _, m, z, n, i in d['pixel']), str([p for p in d['pixel'] if p[3] > 1 or p[5] != 1][:3]) or f"{len(d['pixel'])} compared")
    ck('… and used for the textures of the start', d['bi']['n'] >= 40 and d['bi']['fehler'] == 0, str(d['bi']))
    ck('the programs of shadow and passes are made before the first picture', d['sh']['schatten'] + d['sh']['bild'] >= 6 and not d['sh']['fehler'], str(d['sh']))
    # as with a graphics card: the driver makes the programs beside the page (KHR_parallel_shader_compile, played here: done 15 ms after it was asked for,
    # from the 41st on 60 ms). Asked for while the files come: the same programs in the end, none for nothing; the pictures go up meanwhile; the garden looks the same
    f = lade(port, WEB + '&frueh=1', nach=3, init=PARALLEL, dann=lambda pg: {'sh': json.loads(pg.evaluate("JSON.stringify(LADESHADER.S)")), 'bi': json.loads(pg.evaluate("JSON.stringify(LADEBILDER.S)")),
        'tot': pg.evaluate("GAME.R.info.programs.filter(p => p.usedTimes < 1).length"), 'b': bilder('parallel')(pg)})
    # (how many fit in is a matter of how long the files take: 8 and 13 with this driver, 24 to 26 when nobody waits for one)
    ck('programs asked for early, and none too many', f['dann']['sh']['frueh'] >= 5 and f['dann']['tot'] == 0 and not f['dann']['sh']['fehler'] and abs(f['info']['prog'] - r['info']['prog']) <= 3, f"{f['dann']['sh']} unused {f['dann']['tot']} {f['info']['prog']} programs, without {r['info']['prog']}")
    ck('pictures go up while the driver makes the programs', f['dann']['bi']['neben'] >= 60 and f['dann']['bi']['fehler'] == 0 and d['bi']['neben'] >= 60, f"{f['dann']['bi']} · without the extension {d['bi']}"); print('played driver', abschnitte(f), grafik(f)); print('as it is', abschnitte(r), grafik(r))
    for n in d['b']: x = abweichung(d['b'][n], f['dann']['b'][n]); ck(f'… and the garden looks the same: {n}', x < 6, f'mean difference {x:.1f} of 255')
    ck.errors(f['errs'])
    ck('the lawn is worked out once and done when the page opens', d['boden']['n'] <= 2 and not d['boden']['offen'], str(d['boden']))
    ck.errors(r['errs'])

if 'profil' in WAS:
    klar = os.path.join(V3, 'dist_klar'); dist_daneben(klar)
    b = subprocess.run([sys.executable, 'build.py', '--fast'], cwd=V3, env=dict(os.environ, DIST='dist_klar'), capture_output=True, text=True)
    print((b.stdout or b.stderr).strip()[-200:]); ck('readable build', b.returncode == 0)
    q = server(port + 1, klar)
    try:
        r = lade(port + 1, prof=True); json.dump(r, open(os.path.join(OUT, 'profil.json'), 'w'))
        print('\n'.join(r['lz']['z'])); zeige_dateien(r, r['lz']['e'])
        print('\n== modules by the clock (ms): ' + ', '.join(f'{m} {ms}' for m, ms in r['lz']['w']['module'] if ms >= 20))
        print('\n== callbacks by the clock (ms): ' + ', '.join(f'{m} {ms}' for m, ms in r['lz']['w']['bau'] if ms >= 10))
        profil_auswerten(r, os.path.join(klar, 'index.html'))
        ck('the page opens under the profiler', r['fertig'], f"{r['wand']} s"); ck.errors(r['errs'])
    finally: q.terminate()

if 'vergleich' in WAS:
    # basis.txt: „name commit“ a line, the first is the state this one is held against („vorher“), more only for their times
    BASIS = [z.split()[:2] for z in open(os.path.join(V3, 'extra', 'natur-laden', 'basis.txt')) if z.strip() and not z.startswith('#')]; Q = []; ZU = {}
    for nr, (name, sha) in enumerate(BASIS):
        W = '/tmp/laden_basis_' + sha[:9]
        if not os.path.isdir(os.path.join(W, 'viz3')):
            subprocess.run(['git', '-C', ROOT, 'fetch', '-q', '--depth', '1', 'origin', sha], check=False)
            subprocess.run(['git', '-C', ROOT, 'worktree', 'add', '-q', '--detach', W, sha], check=True)
        if not os.path.exists(os.path.join(W, 'viz3', 'node_modules')): os.symlink(os.path.realpath(os.path.join(V3, 'node_modules')), os.path.join(W, 'viz3', 'node_modules'))
        dist_daneben(os.path.join(W, 'viz3', 'dist'))
        b = subprocess.run([sys.executable, 'build.py', '--fast', '--min'], cwd=os.path.join(W, 'viz3'), capture_output=True, text=True)
        print((b.stdout or b.stderr).strip()[-200:]); ck(f'the build {name}', b.returncode == 0, sha[:9])
        Q.append(server(port + 2 + nr, os.path.join(W, 'viz3', 'dist'))); ZU[name] = port + 2 + nr
    ZU['nachher'] = port; LAGEN = [('schnell', None, 2), ('wie zu Hause', {'ms': 30, 'mbit': 50, 'cpu': 2.5}, 2)]
    try:
        lade(ZU['vorher'])   # the first browser of a machine is several seconds slower, whatever it loads
        for lage, bremse, n in LAGEN:
            R = {k: [] for k in ZU}
            for i in range(n):
                for k in (list(ZU) if i % 2 == 0 else list(ZU)[::-1]):
                    r = lade(ZU[k], bremse=bremse, nach=12, dann=bilder(k) if i == 0 and not bremse else None); a = abschnitte(r); R[k].append((a, r)); print(f"{lage:12s} {k:8s} {a} files {len(r['files'])} {r['info']} then {r['danach']} {grafik(r)}", flush=True)
                    ck(f'{lage} {k} {i + 1}: opens without errors', r['fertig'] and not [e for e in r['errs'] if e.startswith('PAGEERR')], ' | '.join(r['errs'][:2])[:200])
            if not bremse:
                for n, *_ in ORTE:
                    d = abweichung(R['vorher'][0][1]['dann'][n], R['nachher'][0][1]['dann'][n]); ck(f'the same picture before and after: {n}', d < 9, f'mean difference {d:.1f} of 255')
            names = []
            for k in ZU:
                for a, _ in R[k]: names += [x for x in a if x not in names]
            print(f'\n== {lage}: median of {n} loads each, seconds')
            for x in names:
                v = {k: statistics.median([a.get(x, 0) for a, _ in R[k]]) for k in ZU}
                print(f"   {x:22s} " + '   '.join(f'{k} {v[k]:6.1f}' for k in ZU) + f"   {v['nachher'] - v['vorher']:+6.1f}")
            for x in ('n', 'ms', 'max'):
                v = {k: statistics.median([r['danach'][x] for _, r in R[k]]) for k in ZU}; print(f"   the 12 s after it opened, long tasks {x:4s} " + '   '.join(f'{k} {v[k]:6.0f}' for k in ZU))
            # (the numbers must say it too: on 23.12. a run passed every check and its start was 22 seconds longer)
            g = {k: statistics.median([a['Bild steht'] for a, _ in R[k]]) for k in ZU}   # until the garden is on the screen, not only until the page says so
            ck(f'{lage}: the start is not slower than before', all(g['nachher'] <= g[k] * 1.03 + 0.3 for k in ZU), ', '.join(f'{k} {g[k]:.1f} s' for k in ZU) + ' until the picture stands')
            ck(f'{lage}: no longer stall when the garden is open', v['nachher'] <= v['vorher'] * 1.5 + 300, f"longest {v['vorher']:.0f} ms before, {v['nachher']:.0f} ms now")
            mb = {k: sum(f[3] for f in R[k][0][1]['files'] if f[1] < R[k][0][0]['gesamt'] * 1000) / 1e6 for k in ZU}
            print('   files until the end: ' + ', '.join(f'{k} {mb[k]:.1f} MB' for k in ZU))
            json.dump({k: [(a, {q: w for q, w in r.items() if q != 'profil'}) for a, r in v] for k, v in R.items()}, open(os.path.join(OUT, 'vergleich_' + lage.replace(' ', '_') + '.json'), 'w'))
    finally:
        for q in Q: q.terminate()
ck.done()
