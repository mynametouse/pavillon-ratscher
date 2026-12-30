# natur-fluss: does it run smoothly (docs/features/natur-fluss.md)? What a picture costs the page and the graphics – counted with the very script the laptop is
# measured with (tools/pruef/fluss_laptop.js), at the laptop's window, tier „mittel“, the graphics card's name as on the laptop.
#   python3 viz3/test/natur_fluss.py <port> [laptop|zahlen|vergleich|profil|wer]      (several with commas; default zahlen)
# laptop      the script as it is pasted on the laptop, short: one JSON, everything put back, no errors (here the processor draws – its times say nothing)
# zahlen      this state, with the graphics' drawing commands empty: draw calls, triangles, the page's own time per picture, pieces of work over 50 ms, in
#             fourteen situations; the budget: 450 calls, 2.2 million triangles in the usual view, nothing over 50 ms once the garden is open
# vergleich   the same for the states in viz3/extra/natur-fluss/basis.txt („name commit“ a line) and this one, side by side on one machine
# profil      a readable build under Chrome's CPU profiler: which functions a picture's time goes to, and what the pieces over 50 ms were
# oben        … only from above, on the tier „mittel“: does every house still have its walls?
# bilder      the same moments drawn by the state named last in basis.txt and by this one, on the tiers „schnell“ and „mittel“: what is made cheaper must not
#             be seen – the pictures side by side in out/natur_fluss, and how many of their points differ
# programme   render/programme.js: the page opens with the first view's shader programs, makes the others behind the start screen, and none holds up a picture
# entsteht    a finished garden rises from the house outwards, a few things a picture (gbau/gb_3d.js steige): the order, how long the page is held up, the line
#             that counts, three pictures on the way – and in the end the very garden that one go would have laid
# stehen      from the click on a finished garden until it stands: does the picture go on? Every piece of work over 60 ms with the calls it is made of (a readable
#             build under the profiler, nothing is drawn); then every finished garden drawn beside the page (gbau/gb_entwurf.js) and on it: the same?
# verdeckt    the start in a tab nobody sees (boot/laden_takt.js): the browser gives such a page one timer a second and no pictures – it opens all the same
# wer         which things make the draw calls and the triangles, in the usual view: by material and by what they belong to
import sys, os, json, time, re, subprocess, collections, bisect, socket
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import lib
port = int(sys.argv[1]); WAS = (sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else 'zahlen').split(',')
ck = lib.Checks('natur_fluss' + ('' if WAS == ['zahlen'] else '_' + WAS[0])); OUT = lib.out('natur_fluss'); ROOT = lib.ROOT; V3 = os.path.join(ROOT, 'viz3')
MESS = open(os.path.join(ROOT, 'tools', 'pruef', 'fluss_laptop.js'), encoding='utf-8').read()
WEB = '?bauphase=0&lage=echt&tex2=0&gg=1' # (gg: „Garten gestalten“ in its frame, as on the laptop – an automated browser would get the old bar)
GPU = """(() => { const pat = P => { if (!P) return; const g = P.prototype.getParameter; P.prototype.getParameter = function (p) {
  return p === 37446 ? 'ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)' : g.call(this, p); }; };
  pat(window.WebGLRenderingContext); pat(window.WebGL2RenderingContext); })();"""

# the situations beside the six of the script: a garden from a style, a finished one in the evening, rain, snow, the plan from above
MEHR = r"""(() => {
  const P = GAME.P, dreh = v => (s, a) => { if (P.mode === 'walk') P.yaw = a.yaw + v * s; else P.az = a.az + v * 0.6 * s; GAME.render(); },
    boden = (x, y) => KERN.ground(x, y) || 0, garten = () => GAME.view(6.5, 9.5, boden(6.5, 9.5) + 1.62, 215, -4),
    planer = an => (an ? KERN.scenario('gartenbau').run() : GBAU.on && GBAU.exit()), leeren = () => { if (GBAU.draftClear) GBAU.draftClear(GBAU.state.entw.cur); else for (const it of GBAU.state.items.slice()) GBAU.remove(it.id); },
    uhr = m => { CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + m; DN.update(true); },
    mitte = () => { const I = GBAU.state.items, m = v => v.sort((a, b) => a - b)[v.length >> 1]; return I.length ? [m(I.map(i => i.x)), m(I.map(i => i.y))] : [6.5, 9.5]; },
    fuss = () => { const [x, y] = mitte(); GAME.view(x + 3, y + 3, boden(x + 3, y + 3) + 1.62, 220, -6); };
  const idee = q => { planer(true); const i = GBIDEEN.erzeuge(q); GGIDEEN.zeige(i, { still: true, bleib: true }); };
  window.FLUSS_OPT = Object.assign(window.FLUSS_OPT || {}, { mehr: {
    plan: { name: 'Garten planen, von oben', hin: () => { planer(true); GG.ansicht('plan', { ganz: true }); }, ruhe: 1500, bewege: () => { GAME.render(); }, weg: () => planer(false) },
    stil_vogel: { name: 'Stil-Garten im Planer', hin: () => { idee({ gestalt: 'bauerngarten', seed: 2, organ: false, zeit: 60000 }); GG.ansicht('vogel', { ganz: true }); }, ruhe: 4000, bewege: dreh(50) },
    stil_fuss: { name: 'Stil-Garten zu Fuß', hin: () => { planer(false); fuss(); }, ruhe: 1500, bewege: dreh(60) },
    stil_abend: { name: 'Stil-Garten am Abend, 21:40', hin: () => { uhr(1300); fuss(); }, ruhe: 1500, bewege: dreh(60), weg: () => { uhr(840); leeren(); } },
    fertig_vogel: { name: 'fertiger Garten im Planer', hin: () => { planer(true); if (window.GGFERTIG) GGFERTIG.zeige('familiengarten'); else idee({ themen: { familie: 1, natur: 0.6 }, seed: 3, zeit: 60000 }); }, ruhe: 7000, bis: () => !(window.GGFERTIG && GGFERTIG.stand.laeuft), bewege: dreh(50) },
    fertig_fuss: { name: 'fertiger Garten zu Fuß', hin: () => { planer(false); fuss(); }, ruhe: 1500, bewege: dreh(60) },
    fertig_abend: { name: 'fertiger Garten am Abend mit Lichtern', hin: () => { uhr(1300); fuss(); }, ruhe: 2000, bewege: dreh(60), weg: () => { uhr(840); leeren(); } },
    regen: { name: 'Regen im Garten', hin: () => { WETTER.preset('regen'); WETTER.snap && WETTER.snap(); garten(); }, ruhe: 2000, bewege: dreh(60), weg: () => WETTER.preset(null) },
    winter: { name: 'Schnee im Januar', hin: () => { WETTER.preset(WETTER.data && WETTER.data.PRESETS.verschneit ? 'verschneit' : 'schnee'); WETTER.snap && WETTER.snap(); LAUBJAHR.setze(20); garten(); }, ruhe: 2500, bewege: dreh(60), weg: () => { WETTER.preset(null); LAUBJAHR.setze(); } },
  } }); })(); 0"""
ALLE = ['tor', 'garten', 'bungalow', 'wiese', 'abend', 'regen', 'winter', 'planer', 'plan', 'stil_vogel', 'stil_fuss', 'stil_abend', 'fertig_vogel', 'fertig_fuss', 'fertig_abend']

LEEREN = "(() => { const g = GAME.R.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); return 0; })()" # waits until the graphics have done all they were given
# the browser of the tests does not make programs beside the page (KHR_parallel_shader_compile); here it says it does: each one „takes“ 300 ms, four at a time
NEBENBEI = """(() => { for (const C of [window.WebGL2RenderingContext]) { if (!C) continue; const P = C.prototype, ge = P.getExtension, gp = P.getProgramParameter, lp = P.linkProgram, T = new WeakMap(); let frei = [0, 0, 0, 0];
  P.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91b1 } : ge.call(this, n); }; P.linkProgram = function (p) { const t = performance.now(), i = frei.indexOf(Math.min(...frei)); frei[i] = Math.max(frei[i], t) + 300; T.set(p, frei[i]); window.__verlinkt = (window.__verlinkt || 0) + 1; return lp.call(this, p); };
  P.getProgramParameter = function (p, k) { if (k === 0x91b1) return performance.now() >= (T.get(p) || 0); if (performance.now() < (T.get(p) || 0)) { window.__gewartet = (window.__gewartet || 0) + 1; if (window.LOAD_OFFEN) __L_wer.push(new Error().stack.split('\\n').slice(2, 5).join(' ')); } return gp.call(this, p, k); }; } window.__L_wer = []; })();"""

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

def seite(b, p, errs, tier='mittel', query=WEB, leerlauf=True, nebenbei=False):
    """the page at the laptop's size, opened, the clock at two in the afternoon and standing"""
    c = b.new_context(viewport={'width': 1280, 'height': 631}, device_scale_factor=1.5); pg = c.new_page(); lib.preset(pg, tier); pg.add_init_script(GPU)
    if nebenbei: pg.add_init_script(NEBENBEI)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    pg.goto(f'http://localhost:{p}/index.html{query}', timeout=300000, wait_until='domcontentloaded')
    pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=1200000, polling=1000)
    pg.evaluate("window.MODUS && MODUS.choosing && MODUS.close(); if (window.DN && !DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 840; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true); 0")
    if leerlauf:
        # what the start left to the graphics (here the processor: up to a minute of it) is done before anything is counted – else the first places measure its queue
        t0 = time.time(); pg.evaluate("GAME.view(6.5, 9.5, KERN.ground(6.5, 9.5) + 1.62, 215, -4); GAME.render(); 0")
        while time.time() - t0 < 100 and pg.evaluate("!!(window.LADEBILDER && LADEBILDER.S && LADEBILDER.S.nach > 0) || !!(window.PROGRAMME && PROGRAMME.S.an && (PROGRAMME.S.rest > 0 || PROGRAMME.S.offen > 0))"): pg.wait_for_timeout(1000)
        for _ in range(3): pg.evaluate("(() => { const g = GAME.R.getContext(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array(4)); GAME.render(); return 0; })()"); pg.wait_for_timeout(1500)
        print(f'   the graphics have caught up after {time.time() - t0:.0f} s', flush=True)
    return pg

def messen(pg, orte, sek, still, leer, ankunft=1.5, trotzdem=True):
    pg.evaluate(MEHR); pg.evaluate(f"Object.assign(FLUSS_OPT, {{ orte: {json.dumps(orte)}, sek: {sek}, still: {still}, ankunft: {ankunft}, leer: {json.dumps(leer)}, trotzdem: {json.dumps(trotzdem)} }}); 0")
    if leer:
        pg.evaluate("window.FREEZE = true; 0"); pg.wait_for_timeout(300); pg.evaluate(LEEREN)
        # (v59: and the browser has to come round to pictures again – drawn by the processor that takes seconds; begun before, two places were measured without one picture, and what waited was counted as the page's own work)
        pg.evaluate("new Promise(fertig => { let n = 0, t = performance.now(), t0 = t; const f = q => { n = q - t < 40 ? n + 1 : 0; t = q; n > 20 || q - t0 > 60000 ? fertig(0) : requestAnimationFrame(f); }; requestAnimationFrame(f); })")
    print('  ', pg.evaluate(MESS), flush=True); t0 = time.time(); alt = ''; pg.evaluate("window.FREEZE = false; 0")
    while time.time() - t0 < 900:
        pg.wait_for_timeout(2000); s = json.loads(pg.evaluate("JSON.stringify({ l: FLUSS.laeuft, s: FLUSS.stand })"))
        if s['s'] != alt: alt = s['s']; print('  ', round(time.time() - t0), 's', alt, flush=True)
        if not s['l']: break
    return json.loads(pg.evaluate("JSON.stringify(FLUSS.ergebnis)"))

def tafel(name, e):
    print(f"\n== {name}: per picture while moving – draw calls, million triangles, the page's ms (mean, 95 %), of it three's; pieces over 50 ms: moving, standing, arriving")
    for o in e['orte']:
        if 'bewegt' not in o: print(f"   {o['ort']:13s} –"); continue
        b, s, a = o['bewegt'], o['still'], o['ankunft']
        print(f"   {o['ort']:13s} {b['aufrufe']['p50']:5d} (max {b['aufrufe']['max']:5d})  {b['dreiecke']['p50'] / 1e6:5.2f}  {b['seite']['mittel']:6.1f} {b['seite']['p95']:6.1f}  {b['zeichnen']:6.1f}   {b['lang']['n']:2d}/{b['lang']['max']:4d}  {s['lang']['n']:2d}/{s['lang']['max']:4d}  {a['lang']['n']:2d}/{a['lang']['max']:5d}  still {s['aufrufe']['max']:5d}  +{o['neueProgramme']} programs, {o['speicher']['js']} MB, {o['speicher']['texturen']} tex  {o['takte'][:4]}")
    if e.get('lang'): print('   longest:', e['lang'][:8])
    for o in e['orte']:
        if o.get('neu'): print(f"   new shader programs, {o['ort']}: " + ' · '.join(o['neu']))
    if e.get('fehler'): print('   faults:', e['fehler'][:8])

# ---- which things make the calls: one picture, every draw written down with its material and the thing it belongs to
WER = r"""() => { const R = GAME.R, rbd = R.renderBufferDirect, L = [], scn = GAME.scene;
  const wem = o => { const n = []; for (let q = o; q && q !== scn; q = q.parent) if (q.name) n.push(q.name.replace(/[-_ ]?\d+(_\d+)*$/g, '#')); return n.length ? n[n.length - 1] + (n.length > 1 ? ' > ' + n[0] : '') : '(ohne Namen) ' + (o.geometry && o.geometry.type || ''); };
  R.renderBufferDirect = function (camera, scene, g, m, o, gr) { if (o.isInstancedMesh && scene === scn && (!o.count || o._zusammen)) return rbd.call(this, camera, scene, g, m, o, gr); /* (skipped: render/werte.js) */ const n = g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0, c = Math.min(gr ? gr.count : n, g.drawRange.count) / 3 * (o.isInstancedMesh ? o.count : 1);
    let t = o; while (t.parent) t = t.parent; L.push([t !== scn ? 'Durchgang' : scene && scene.isScene && !m.isMeshDepthMaterial ? 'Bild' : 'Schatten', wem(o), (m.name || m.type) + (m.transparent ? ' durchsichtig' : ''), c, o.isInstancedMesh ? 1 : 0]); return rbd.call(this, camera, scene, g, m, o, gr); };
  try { R.shadowMap.needsUpdate = true; GAME.shot(); } finally { R.renderBufferDirect = rbd; } return JSON.stringify(L); }"""

def wer(pg, name):
    L = json.loads(pg.evaluate(WER)); print(f'\n== {name}: who draws ({len(L)} calls, {sum(x[3] for x in L) / 1e6:.2f} million triangles)')
    for art in ('Bild', 'Schatten', 'Durchgang'):
        T = [x for x in L if x[0] == art]; print(f'-- {art}: {len(T)} calls, {sum(x[3] for x in T) / 1e6:.2f} million triangles')
        for was, i in (('thing', 1), ('material', 2)):
            C = collections.defaultdict(lambda: [0, 0])
            for x in T: C[x[i]][0] += 1; C[x[i]][1] += x[3]
            n = 22 if art == 'Bild' else 12
            print(f'   by {was}, most calls:     ' + ' · '.join(f'{k} {v[0]}×/{v[1] / 1000:.0f}k' for k, v in sorted(C.items(), key=lambda q: -q[1][0])[:n]))
            print(f'   by {was}, most triangles: ' + ' · '.join(f'{k} {v[0]}×/{v[1] / 1000:.0f}k' for k, v in sorted(C.items(), key=lambda q: -q[1][1])[:n]))
    return L

def profil_auswerten(P, nav, html, von, bis, lang):
    """self and whole time per function between von and bis (ms of the page's clock), and for every long piece of work what it was"""
    zeilen = open(html, encoding='utf-8').read().split('\n'); anf = [(i, m.group(1).replace('node_modules/', '')) for i, z in enumerate(zeilen) for m in [re.match(r'^// ((?:src|node_modules|\.\./|\.pav)[^ ]*)$', z)] if m]; ST = [a for a, _ in anf]
    def modul(cf):
        if 'index.html' not in cf['url']: return '(' + (cf['url'].split('/')[-1][:24] or 'browser') + ')'
        i = bisect.bisect_right(ST, cf['lineNumber']) - 1; return anf[i][1].replace('src/', '') if i >= 0 else '(page)'
    N = {n['id']: n for n in P['nodes']}; E = {c: n['id'] for n in P['nodes'] for c in n.get('children', [])}
    nm = {i: ((n['callFrame']['functionName'] or '(anon)') + ' ' + modul(n['callFrame']) + ':' + str(n['callFrame']['lineNumber'] + 1)) for i, n in N.items()}
    def kette(i):
        k = []
        while i: k.append(nm[i]); i = E.get(i)
        return k
    K = {}; self_, ganz, stk = collections.Counter(), collections.Counter(), [collections.Counter() for _ in lang]; summe = 0; t = P['startTime']; dt = P['timeDeltas']
    for i, sid in enumerate(P['samples']):
        t += dt[i]; ms = (t - nav * 1e6) / 1000; d = (dt[i + 1] if i + 1 < len(dt) else 0) / 1000
        if not von <= ms <= bis or N[sid]['callFrame']['functionName'] == '(idle)': continue
        if sid not in K: K[sid] = kette(sid)
        summe += d; self_[nm[sid]] += d
        for x in set(K[sid]): ganz[x] += d
        for j, (a, l) in enumerate(lang):
            if a <= ms <= a + l:
                for x in set(K[sid]): stk[j][x] += d
    print(f'   {summe:.0f} ms of work in {bis - von:.0f} ms'); global BAEUME; BAEUME = lambda: [baum(P, nav, nm, a, l) for a, l in lang]
    print('   self:  ' + '\n          '.join(f'{v:7.0f} {k}' for k, v in self_.most_common(40)))
    print('   whole: ' + '\n          '.join(f'{v:7.0f} {k}' for k, v in ganz.most_common(60) if not k.startswith(('(root)', '(program)'))))
    for (a, l), c in zip(lang, stk): print(f'   piece of {l:.0f} ms at {a - von:.0f}: ' + ' | '.join(f'{v:.0f} {k}' for k, v in c.most_common(16) if not k.startswith('(root)')))

GRAFIK = {'bufferData', 'bufferSubData', 'texImage2D', 'texSubImage2D', 'texImage3D', 'texSubImage3D', 'texStorage2D', 'compressedTexSubImage2D', 'compressedTexImage2D', 'generateMipmap', 'getProgramParameter', 'getProgramInfoLog', 'getShaderParameter', 'linkProgram', 'compileShader', 'getError', 'getImageData', 'readPixels', 'clientWaitSync', 'finish', 'flush', 'getUniformLocation', 'getActiveUniform', 'getActiveAttrib', 'getAttribLocation'}
def grafik(P, nav, lang):
    """of each long piece the ms [the page stood waiting for the graphics to take something (here the processor draws: an upload waits until all before it is done),
    the browser cleared up its memory]"""
    N = {n['id']: n['callFrame'] for n in P['nodes']}; aus = [[0.0, 0.0] for _ in lang]; t = P['startTime']; dt = P['timeDeltas']
    for i, sid in enumerate(P['samples']):
        t += dt[i]; ms = (t - nav * 1e6) / 1000; c = N[sid]; f = c['functionName']
        if c['url'] or not (f in GRAFIK or f == '(garbage collector)'): continue
        d = (dt[i + 1] if i + 1 < len(dt) else 0) / 1000
        for j, (a, l) in enumerate(lang):
            if a <= ms <= a + l: aus[j][f not in GRAFIK] += d
    return aus

def baum(P, nav, nm, a, l):
    """the calls of one long piece of work as a tree: what took at least a twentieth of it"""
    E = {c: n['id'] for n in P['nodes'] for c in n.get('children', [])}; Z = {'n': '', 'ms': 0, 'k': {}}; t = P['startTime']; dt = P['timeDeltas']; wege = {}
    for i, sid in enumerate(P['samples']):
        t += dt[i]; ms = (t - nav * 1e6) / 1000
        if not a <= ms <= a + l or nm[sid].startswith('(idle)'): continue
        d = (dt[i + 1] if i + 1 < len(dt) else 0) / 1000
        if sid not in wege:
            k, q = [], sid
            while q: k.append(nm[q]); q = E.get(q)
            wege[sid] = k[::-1][1:]
        Z['ms'] += d; q = Z
        for n in wege[sid]: q = q['k'].setdefault(n, {'n': n, 'ms': 0, 'k': {}}); q['ms'] += d
    print(f'   piece of {l:.0f} ms:')
    def geh(z, tief):
        for q in sorted(z['k'].values(), key=lambda x: -x['ms']):
            if q['ms'] < max(8, 0.05 * Z['ms']) or tief > 24: continue
            namen = [q['n']]
            while len(q['k']) and max(x['ms'] for x in q['k'].values()) > 0.93 * q['ms'] and len(namen) < 12: q = max(q['k'].values(), key=lambda x: x['ms']); namen.append(q['n'])
            print('      ' + '  ' * tief + f"{q['ms']:.0f} " + ' > '.join(x.split(':')[0] for x in namen)[:300]); geh(q, tief + 1)
    geh(Z, 0)

STAND = "JSON.stringify([GAME.P.mode, GAME.P.x, GAME.P.y, GAME.P.yaw, Math.round(CLOCK.t % 1440), GBAU.on, GBAU.state.items.length, requestAnimationFrame.toString().length, GAME.R.info.autoReset])"
if 'laptop' in WAS:
    errs = []
    with lib.browser() as b:
        pg = seite(b, port, errs, leerlauf=False); vor = pg.evaluate(STAND); LADE = lambda q: q.evaluate("JSON.stringify(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)]))"); lade = LADE(pg)
        e = messen(pg, ['tor', 'garten', 'bungalow', 'wiese', 'abend', 'planer'], 5, 2, False, 2); json.dump(e, open(os.path.join(OUT, 'laptop.json'), 'w'), indent=1); tafel('as on the laptop (software graphics: the times say nothing)', e)
        nach = pg.evaluate(STAND); pg.wait_for_timeout(2500)
        ck('the measuring script gives one JSON with six places', len(e['orte']) == 6 and all('bewegt' in o for o in e['orte']) and sum(o['bewegt']['aufrufe']['p50'] > 0 for o in e['orte']) >= 2, json.dumps([o['ort'] for o in e['orte']]) + ' ' + str(e.get('fehler')))
        ck('… with the machine, the start and the memory', e['rechner']['kerne'] and e['start']['fertig'] and e['start']['aufbau'] and e['orte'][0]['speicher']['js'], json.dumps(e['start'])[:400])
        ck('… and puts everything back', vor == nach, f'{vor} → {nach}'); ck('… without a fault', not e['fehler'], str(e['fehler'])); ck('one can read it in 20 kB', len(json.dumps(e)) < 20000, str(len(json.dumps(e))))
        la, lb = (dict(json.loads(x)) for x in (lade, LADE(pg))); anders = {k: [str(la.get(k))[:90], str(lb.get(k))[:90]] for k in set(la) | set(lb) if la.get(k) != lb.get(k) and k not in ('pav-puls', 'pav-haenger')} # (these two are the page's own diary of how it runs, written every half minute)
        ck('… the browser\'s store too', not anders, json.dumps(anders, ensure_ascii=False)[:600])
        # the screen off: one picture a second – it stops at once, says why, and keeps the start and the machine
        pg.evaluate("window.__raf = requestAnimationFrame; window.requestAnimationFrame = f => setTimeout(() => __raf(f), 900); 0"); g = messen(pg, ['tor'], 1, 1, False, 1, trotzdem=False); pg.evaluate("window.requestAnimationFrame = __raf; 0")
        ck('the screen off (one picture a second): it stops and says so, the start is there', 'unter 20 Bildern' in str(g.get('abgebrochen')) and g['orte'] == [] and g['start']['fertig'], json.dumps(g)[:200])
        x = pg.evaluate("(() => new Promise(r => { const f = GAME.R.info.render.frame; GAME.P.yaw += 5; GAME.render(); const t0 = performance.now(), i = setInterval(() => { const n = GAME.R.info.render.frame - f; if (n > 0 || performance.now() - t0 > 40000) { clearInterval(i); r(n); } }, 500); }))()"); ck('the garden runs on afterwards', x > 0, str(x)) # (six seconds until V64: a machine without a graphics card draws one picture in that time)
    ck.errors(errs)

if 'programme' in WAS:
    # render/programme.js: the loading screen waits for the first view's shader programs only, the rest comes behind the start screen; one that is not ready holds up nothing
    errs = []
    with lib.browser() as b:
        pg = seite(b, port, errs, leerlauf=False, nebenbei=True); J = lambda js: json.loads(pg.evaluate(f'JSON.stringify({js})')); P = J('PROGRAMME.S'); n = J('GAME.R.info.programs.length'); print('   at the opening:', json.dumps(P), n, 'programs;', [x[1] for x in J('LOADLOG.steps') if x[1].startswith('Shader: ')], flush=True)
        ck('the page opens before the last program is made', P['an'] and P['rest'] > 100, json.dumps(P)); t0 = time.time()
        while time.time() - t0 < 240 and pg.evaluate('PROGRAMME.S.rest > 0 || PROGRAMME.S.offen > 0'): pg.wait_for_timeout(1000)
        P = J('PROGRAMME.S'); m = J('GAME.R.info.programs.length'); ck('the others are made in the background', P['rest'] == 0 and P['offen'] == 0 and m > n, f'{n} → {m} programs in {time.time() - t0:.0f} s, {json.dumps(P)}')
        # a picture of the loop shows what the complete one shows
        ZAHL = "(k => { const R = GAME.R, f = R.renderBufferDirect; let n = 0; R.renderBufferDirect = function (c, s, g, m, o, gr) { if (s === GAME.scene) n++; return f.call(this, c, s, g, m, o, gr); }; const a = PROGRAMME.S.ausgelassen; try { k === null ? GAME.shot() : 0; } finally { if (k === null) R.renderBufferDirect = f; } window.__zaehl = { get n() { return n; }, aus: () => (R.renderBufferDirect = f, PROGRAMME.S.ausgelassen - a) }; return n; })"
        voll = pg.evaluate(f"(() => {{ GAME.view(6.5, 9.5, KERN.ground(6.5, 9.5) + 1.62, 215, -4); GAME.step(0.1); return {ZAHL}(null); }})()"); pg.evaluate(f"{ZAHL}(1); GAME.render(); 0"); pg.wait_for_timeout(9000); z = J('[__zaehl.n, __zaehl.aus()]')
        ck('… and the pictures of the loop leave nothing out any more', z[0] >= voll * 0.95 and z[1] == 0, f'{z} against {voll} draws in one complete picture')
        # something with a program nobody has: left out until it is there, a painted thing keeps its old coat meanwhile, the page does not stand still
        pg.evaluate("""(() => { const T = GAME.scene.children.find(o => o.isMesh && o.material && o.material.isMeshStandardMaterial).material.constructor, M = (k, c) => { const m = new T({ color: c }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight *= 0.999' + k + ';\\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'probe' + k; return m; };
          const v = GAME.scene.children.find(o => o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.material.isMeshStandardMaterial && o.geometry.attributes.uv && o.geometry.attributes.normal && o.geometry.attributes.position.count < 3000), k = new v.constructor(v.geometry.clone(), v.material); k.name = 'probe'; k.frustumCulled = false; k.userData.noMerge = true; GAME.scene.add(k); window.__P = { k, M, L: [] };
          const o = new PerformanceObserver(l => { for (const e of l.getEntries()) __P.L.push(Math.round(e.duration)); }); o.observe({ type: 'longtask' }); GAME.render(); })(); 0"""); pg.wait_for_timeout(6000)
        pg.evaluate("(() => { const S = PROGRAMME.S; __P.a = [S.ausgelassen, S.alt]; __P.k.material = __P.M(1, 0xff0000); GAME.render(); })(); 0"); t0 = time.time() # (here a picture takes seconds: waited for, not counted)
        while time.time() - t0 < 60 and not pg.evaluate("PROGRAMME.S.offen === 0 && __P.k._pavMat === __P.k.material"): pg.wait_for_timeout(1000)
        z = J("({ a: __P.a, b: [PROGRAMME.S.ausgelassen, PROGRAMME.S.alt], offen: PROGRAMME.S.offen, da: !!GAME.R.properties.get(__P.k.material).currentProgram, neu: __P.k._pavMat === __P.k.material, lang: __P.L })"); print('   a thing painted with a new program:', json.dumps(z), flush=True)
        ck('a painted thing gets its new coat as soon as the program is there', z['da'] and z['neu'] and z['offen'] == 0, json.dumps(z)); pg.evaluate("GAME.scene.remove(__P.k); GAME.render(); 0")
        ck('no faults', not J('PROGRAMME.S').get('fehler') and not J('LADESHADER.S').get('fehler'), json.dumps([J('PROGRAMME.S').get('fehler'), J('LADESHADER.S').get('fehler')]))
    ck.errors(errs)

if 'verdeckt' in WAS:
    # what Chrome does to a tab behind another one or behind a dark screen: hidden, every timer at least a second, requestAnimationFrame never – the clock of a worker goes on
    ZU = """(() => { for (const [k, v] of [['hidden', true], ['visibilityState', 'hidden']]) Object.defineProperty(document, k, { configurable: true, get: () => (window.__offen ? { hidden: false, visibilityState: 'visible' }[k] : v) });
      const st = window.setTimeout.bind(window), raf = window.requestAnimationFrame.bind(window), W = []; window.__warten = 0; window.setTimeout = (f, ms, ...a) => { if (!window.__offen && (ms || 0) < 1000) window.__warten++; return st(f, window.__offen ? ms : Math.max(1000, ms || 0), ...a); };
      window.requestAnimationFrame = f => (window.__offen ? raf(f) : (W.push(f), W.length)); window.__auf = () => { window.__offen = true; for (const f of W.splice(0)) raf(f); document.dispatchEvent(new Event('visibilitychange')); }; })();"""
    errs = []; E = {}
    with lib.browser() as b:
        for name, q, zu in (('seen', '', False), ('unseen', '', True), ('unseen, without LADETAKT', '&noladetakt', True)):
            c = b.new_context(viewport={'width': 1280, 'height': 631}); pg = c.new_page(); lib.preset(pg, 'schnell'); pg.add_init_script(GPU)
            if zu: pg.add_init_script(ZU)
            pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); t0 = time.time(); pg.goto(f'http://localhost:{port}/index.html{WEB}{q}', timeout=300000, wait_until='domcontentloaded')
            try: pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=300000, polling=500); E[name] = round(time.time() - t0, 1)
            except Exception: E[name] = None
            Z = json.loads(pg.evaluate("JSON.stringify([window.__warten || 0, window.LADETAKT ? LADETAKT.S : null, ((window.LOADLOG && LOADLOG.steps) || []).slice(-1)])")); print(f'   {name}: open after {E[name]} s; {Z}', flush=True)
            if name == 'unseen' and E[name]:
                pg.evaluate("__auf(); 0"); pg.wait_for_timeout(4000); f = pg.evaluate("GAME.R.info.render.frame"); pg.evaluate("GAME.render(); 0"); pg.wait_for_timeout(6000); ck('looked at again: it draws', pg.evaluate("GAME.R.info.render.frame") > f, f)
            c.close()
    ck('the start in a tab nobody sees takes about as long as in one that is seen', E['unseen'] and E['unseen'] < 1.6 * E['seen'] + 10, json.dumps(E)); ck('(without the worker\'s clock it would not)', E['unseen, without LADETAKT'] is None or E['unseen, without LADETAKT'] > E['unseen'] + 5, json.dumps(E)); ck.errors(errs)

if 'entsteht' in WAS:
    import base64
    errs = []
    with lib.browser() as b:
        pg = seite(b, port, errs); J = lambda js: json.loads(pg.evaluate(f'JSON.stringify({js})')); pg.evaluate("KERN.scenario('gartenbau').run(); 0"); pg.wait_for_timeout(5000); pg.evaluate(LEEREN)
        # what is put up at a time, how long that takes, what the line below says; at a fifth, half and four fifths of the garden a picture (its time is not counted)
        pg.evaluate("""(() => { const W = window.__E = { L: [], T: [], P: [], r: null, bild: 0 }, bare = GRASS.bareBuendel, t0 = performance.now(), n = () => GB3D.LIVE.size, ST = [11, 28, 45];
          GRASS.bareBuendel = fn => { const a = performance.now(); bare(fn); const b = performance.now(); W.L.push([Math.round(a - t0 - W.bild), Math.round(b - a), n()]); if (ST.length && n() >= ST[0]) { ST.shift(); GAME.shot(); W.P.push([n(), document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.88)]); W.bild += performance.now() - b; } };
          new MutationObserver(() => { for (const e of document.querySelectorAll('.toast')) if (!e.hidden && !W.T.includes(e.textContent)) W.T.push(e.textContent); }).observe(document.getElementById('toast').parentElement, { childList: true, characterData: true, subtree: true });
          GGFERTIG.zeige('familiengarten').then(r => { W.r = r || {}; W.s = Math.round(performance.now() - t0 - W.bild) / 1000; GRASS.bareBuendel = bare; }); })(); 0""")
        t0 = time.time()
        while time.time() - t0 < 180 and not pg.evaluate('!!__E.r'): pg.wait_for_timeout(500)
        pg.wait_for_timeout(1500); L, T = J('__E.L'), J('__E.T'); r = J('__E.r') or {}; n = J('GBAU.state.items.length'); print(f"   the whole garden after {pg.evaluate('__E.s')} s; put up [when, ms, things then]: {L}\n   the line: {T}", flush=True)
        for k, (m, d) in enumerate(J('__E.P')): open(os.path.join(OUT, f'entsteht_{k + 1}_{m}_dinge.jpg'), 'wb').write(base64.b64decode(d.split(',')[1]))
        pg.evaluate('for (let i = 0; i < 10; i++) GAME.step(0.05); 0'); lib.shot(pg, OUT, 'entsteht_4_fertig')
        ck('a finished garden is laid out, all of it', r.get('ok') and pg.evaluate('GB3D.LIVE.size') == n > 40, f"{r} {pg.evaluate('GB3D.LIVE.size')} of {n}"); ck('a few things a picture (three steps at least; where the pictures take long a bite is up to 90 ms: core/haeppchen.js)', len(L) >= (4 if sum(x[1] for x in L) > 180 else 3) and L[0][2] < n / 3, str(L)) # (v25-erleben: behind the held picture of the garden as it was the bites are 36 ms instead of 8 – gg/gg_ideen.js zeigeLangsam)
        W = J("[...GB3D.LIVE.values()].map(l => [GB3D.stufe(l.it), Math.hypot(l.it.x - BUILD.bungalow.descs[0].b.c[0], l.it.y - BUILD.bungalow.descs[0].b.c[1])])"); ck('the ground, what is built, what grows – each from the house outwards', all(a[0] < b[0] or a[0] == b[0] and a[1] <= b[1] + 0.01 for a, b in zip(W, W[1:])), str([[a, round(w)] for a, w in W])) # (v26-fluss)
        E = [t for t in T if 'entsteht' in t]; ck('the line below says how long it still takes, and in the end what stands there', E and all('noch etwa' in t or 'gleich fertig' in t for t in E) and 'Familiengarten' in T[-1], str(E[:2] + T[-2:]))
        # (90 ms until V26; a GitHub machine shares its processor with others: 103 ms seen there on 23.12.2026, the other eight steps 2 to 54 ms)
        ck('no step of it holds the page up (16 ms and the thing it is at: none over 130 ms)', max(x[1] for x in L) < 130, str(sorted(x[1] for x in L)))
        F = J('GBENTWURF.stand'); x = pg.evaluate("GBAU.state.items.filter(i => i.typ === 'ding' || /^ufer/.test(i.typ)).length"); ck('drawn and built beside the page', F['n'] >= 1 and F['bauten'] == 2 * (n - x) and not F['fehler'], json.dumps(F) + f' of {n} things {x} are built here') # (v26-fluss: each for the garden and for the plan)
        # v26-fluss: the next garden in its three steps, a picture of each (on a slow machine it is one dissolve: the steps are asked for here)
        pg.evaluate("""(() => { const W = window.__W = { P: [], r: null, n: GGIDEEN.wellen.n }, B = BLENDE, los = B.los; GGIDEEN.wellen.immer = true; B.S.immer = true; const f = GB3D.sync; const el = () => document.getElementById('blende');
          const o = new MutationObserver(() => { const e = el(); if (e && e.classList.contains('weg') && !o.da) { o.da = 1; GAME.shot(); W.P.push([GB3D.LIVE.size, document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.88)]); } else if (!e || !e.classList.contains('weg')) o.da = 0; }); setTimeout(function w() { if (el()) o.observe(el(), { attributes: true, attributeFilter: ['class'] }); else setTimeout(w, 50); }, 10);
          GGFERTIG.zeige('rosenbogen').then(r => { W.r = r || {}; }); W.zu = () => { o.disconnect(); GGIDEEN.wellen.immer = false; }; })(); 0"""); t0 = time.time()
        # (the last one dissolves by itself once what is under it is ready, counted in pictures: here one or two a second)
        while time.time() - t0 < 240 and not pg.evaluate('__W.r && (__W.P.length > 2 || !BLENDE.an)'): pg.wait_for_timeout(500)
        pg.wait_for_timeout(1500); pg.evaluate('__W.zu(); 0')
        P = J('__W.P'); print('   the steps of the next garden, things at each:', [x[0] for x in P], round(time.time() - t0), 's', flush=True)
        for k, (m, d) in enumerate(P): open(os.path.join(OUT, f'wellen_{k + 1}_{m}_dinge.jpg'), 'wb').write(base64.b64decode(d.split(',')[1]))
        # (23.12.2026: where one picture takes longer than 2.8 s – GitHub, once in two runs – a step is passed by while the picture before it still stands: gg/gg_ideen.js welle;
        # the program counts them itself)
        w = pg.evaluate('GGIDEEN.wellen.n - __W.n'); ck('the next garden comes up in three steps: its ground, what is built, what grows', w == 2 and 2 <= len(P) <= 3 and all(x[0] < y[0] for x, y in zip(P, P[1:])) and P[-1][0] == J('GBAU.state.items.length'), str([w, [x[0] for x in P]])); pg.evaluate("GGFERTIG.zeige('familiengarten'); 0"); pg.wait_for_timeout(1000)
        while time.time() - t0 < 400 and pg.evaluate("GGFERTIG.stand.laeuft || GGFERTIG.stand.gezeigt !== 'familiengarten'"): pg.wait_for_timeout(500)
        # the same garden in one go
        Z = "(() => { let t = 0; for (const l of GB3D.LIVE.values()) t += l.tris; return [GB3D.LIVE.size, Math.round(t), GAME.COL.filter(c => c[6] === 'gbau' && c[5] > c[4]).length, GAME.WALK.filter(w => w[4] > -49 && w[9]).length]; })()"
        # (the pictures of the perennials come when they come: the beds are built anew then)
        t0 = time.time(); a = J(Z)
        while time.time() - t0 < 60:
            pg.wait_for_timeout(3000); pg.evaluate('GAME.step(0.05); 0'); z = J(Z)
            if z == a and pg.evaluate('GBKARTEN.bereit'): break
            a = z
        a = J(Z); ms = pg.evaluate("(() => { const I = GBAU.state.items; GB3D.sync([]); const t = performance.now(); GB3D.sync(I); return Math.round(performance.now() - t); })()"); z = J(Z); ck('the same garden as in one go: things, triangles, what one bumps into and walks on', a == z, f'{a} {z}, in one go {ms} ms')
        # the free things' models in the batches (gbau/gb_buendel.js): everything drawn once, in fewer calls
        G = """(() => { const R = GAME.R, f = R.renderBufferDirect, Z = [0, 0, 0]; R.renderBufferDirect = function (c, s, g, m, o, gr) { if (!(o.isInstancedMesh && !o.count)) { const t = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); if (s === GAME.scene) { Z[0]++; Z[1] += Math.round(t); } else if (!s && m.isMeshDepthMaterial) Z[2]++; } return f.call(this, c, s, g, m, o, gr); }; R.shadowMap.needsUpdate = true; GAME.shot(); R.renderBufferDirect = f; return Z; })()"""
        # (the world stands still while it is counted: a car, a bird, a tree's level changing between the two pictures is a triangle more or less)
        pg.evaluate('for (let i = 0; i < 6; i++) { GAME.step(0.2); GAME.shot(); } window.FREEZE = true; 0'); pg.wait_for_timeout(500); a = J(G); pg.evaluate('GBBUENDEL.schalte(false); GAME.shot(); 0'); z = J(G); pg.evaluate('GBBUENDEL.schalte(true); window.FREEZE = false; 0'); ck('in the batches everything is drawn once, in fewer calls', a[1] == z[1] and a[0] < z[0] - 80, f'with batches {a}, without {z} (calls, triangles, calls of the shadow)')
    ck.errors(errs)

if 'stehen' in WAS:
    # v26-fluss: „Erster Klick auf einen fertigen Garten: Es bewegt sich weiter, kein Stück über 100 ms auf dem GitHub-Rechner“
    klar = os.path.join(V3, 'dist_klar'); dist_daneben(klar)
    r = subprocess.run([sys.executable, 'build.py', '--fast'], cwd=V3, env=dict(os.environ, DIST='dist_klar'), capture_output=True, text=True); print((r.stdout or r.stderr).strip()[-160:]); ck('readable build', r.returncode == 0)
    q = server(port + 1, klar); errs = []
    try:
        with lib.browser() as b:
            pg = seite(b, port + 1, errs); J = lambda js: json.loads(pg.evaluate(f'JSON.stringify({js})')); cdp = pg.context.new_cdp_session(pg); cdp.send('Performance.enable'); cdp.send('Profiler.enable'); cdp.send('Profiler.setSamplingInterval', {'interval': 500})
            pg.evaluate("KERN.scenario('gartenbau').run(); 0"); t0 = time.time()
            # (the start is over: its last programs are made – here the processor makes them, and whatever goes to the graphics meanwhile waits in the queue behind
            # them, seconds at a time; the picture of the brook's plants is painted, which under a test is done in one go: gbau/gb_bachufer_mat.js gruen)
            while time.time() - t0 < 240 and pg.evaluate("!!window.PROGRAMME && (PROGRAMME.S.rest > 0 || PROGRAMME.S.offen > 0)"): pg.wait_for_timeout(1000)
            pg.evaluate("try { GB3D.mat('u_gruen', {}); } catch (e) {} 0"); pg.wait_for_timeout(5000); pg.evaluate(LEEREN); print(f'   the start has settled after {time.time() - t0:.0f} s more', flush=True)
            # nothing is drawn: what the page itself does with its time
            pg.evaluate("(() => { const g = GAME.R.getContext(); for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'readPixels']) g[k] = () => {}; window.__L = []; new PerformanceObserver(l => { for (const e of l.getEntries()) __L.push([e.startTime, e.duration]); }).observe({ type: 'longtask' }); window.__B = []; (function f() { __B.push(performance.now()); if (__B.length > 20000) __B.splice(0, 9000); requestAnimationFrame(f); })(); })(); 0"); pg.wait_for_timeout(2500)
            for id, was in (('familiengarten', 'the first click'), ('rosenbogen', 'the next one')):
                pg.evaluate('__L.length = 0; __B.length = 0; 0'); cdp.send('Profiler.start'); a = pg.evaluate("(() => { const t = performance.now(); window.__r = null; GGFERTIG.zeige('%s').then(r => { window.__r = [r || {}, performance.now()]; }); return t; })()" % id); t0 = time.time()
                while time.time() - t0 < 200 and not pg.evaluate('!!window.__r'): pg.wait_for_timeout(300)
                pg.wait_for_timeout(3000); z = pg.evaluate('performance.now()'); R = J('window.__r') or [{}, z]; L = sorted(J('__L'), key=lambda x: -x[1]); B = J('__B'); G = sorted((round(y - x) for x, y in zip(B, B[1:])), reverse=True); P = cdp.send('Profiler.stop')['profile']; nav = {x['name']: x['value'] for x in cdp.send('Performance.getMetrics')['metrics']}['NavigationStart']
                print(f"\n== {was} ({id}): there after {(R[1] - a) / 1000:.1f} s, {len(B)} pictures meanwhile; longest pieces {[round(x[1]) for x in L[:20]]}, longest between two pictures {G[:12]}; {J('GBENTWURF.stand')}", flush=True)
                profil_auswerten(P, nav, os.path.join(klar, 'index.html'), a, z, [x for x in L if x[1] > 60][:14]); BAEUME()
                ck(f'{was}: the garden is there', R[0].get('ok'), str(R[0])[:200]); L = [x for x in L if x[0] >= a]; W = grafik(P, nav, L); E = sorted(([round(x[1] - w - m), round(m), round(w)] for x, (w, m) in zip(L, W)), reverse=True); print(f'   {was}: the longest pieces [the page\'s own work, clearing up the memory, waiting for the graphics]: {E[:14]}', flush=True)
                # (the lead, 23.12.2026, for V26: 0.35 s is the limit on a GitHub machine, which shares its processor with others – 135 to 280 ms there, before V26 1,750 ms twice;
                # what is left is one piece: today's small things put out of the way, werk/platz_loesen.js heraus)
                ck(f'{was}: the picture goes on, none of the page\'s own work holds it up for more than a third of a second', not E or E[0][0] <= 350, str(E[:8]))
                ck(f'{was}: nor does the browser clearing up its memory', max([x[1] for x in E] or [0]) <= 100, str(sorted(E, key=lambda x: -x[1])[:4]))
            # the library: every shelf opened once. A click asks for the next picture (GG.neu); from before that picture's callback until the shelf stands there with its
            # layout (what is drawn afterwards – pictures – comes by itself), and from the click on, with the garden's own picture between
            pg.evaluate("""(async () => { const L = {}, bild = f => new Promise(r => requestAnimationFrame(() => r(f && f()))); for (let k = 0; k < 40; k++) { const b = [...document.querySelectorAll('.gg-fach')].find(q => !((q.dataset.regal + ' ' + q.dataset.fach) in L)); if (!b) break; const n = b.dataset.regal + ' ' + b.dataset.fach, c = performance.now(); let t = 0; bild(() => (t = performance.now())); b.click(); await bild(() => { void document.body.offsetHeight; const z = performance.now(); L[n] = [Math.round(z - t), Math.round(z - c), document.querySelectorAll('.gg-liste .gg-card, .gg-liste h5').length]; }); await bild(); await bild(); } window.__reg = L; })()""")
            B = J('window.__reg') or {}; print('   the shelves [ms to build one, ms from the click on, cards and headings in it]:', json.dumps(B), flush=True)
            # (… the same for a shelf, up to the picture it stands in; the prices on its cards come from beside the page since V26: before, „Bauten“ took a second)
            print('   prices from beside the page:', J('GBENTWURF.stand'), flush=True)
            # (the first shelf with prices is opened here before they are all there: 345 ms on GitHub on 23.12.2026, 977 before; every other one 15 to 75 ms)
            if B: X = sorted((x[1] for x in B.values()), reverse=True); ck('every shelf of the library opens without holding the picture up', X[0] <= 450 and X[1] <= 250 and min(x[2] for x in B.values()) > 0, str(sorted(B.items(), key=lambda x: -x[1][1])[:5]))
            # beside the page and on it: the same garden
            pg.evaluate("""(async () => { const A = []; for (const g of GGFERTIG.liste) { const o = () => ({ gestalt: g.id, seed: g.beste[0], zeit: 1e9, zeig: [{ zeig: g.zeig[0], sicht: g.sicht || '' }, { zeig: g.zeig[1], sicht: '' }] }), a = await GBIDEEN.erzeugeLangsam(o(), () => new Promise(r => setTimeout(r, 0))), n = GBENTWURF.stand.n,
              b = GBIDEEN.erzeuge(o()); b.blicke = o().zeig.map(z => GBIDBLICK.platz(b, Object.assign({ site: GGIDEEN.site0(), db: GPLAN.data.db }, z))); const x = JSON.stringify(a), y = JSON.stringify(b); let i = 0; while (i < x.length && x[i] === y[i]) i++; A.push([g.id, x === y, n, x === y ? '' : x.slice(i - 60, i + 60) + ' || ' + y.slice(i - 60, i + 60)]); }
              const flach = (k, v) => (typeof v === 'function' ? { sagt: v() } : k === 'vorab' ? undefined : v), da = new Map(), F = {}; for (const g of GGFERTIG.liste) for (const it of (await GGFERTIG.idee(g.id)).items) da.set(it.typ + JSON.stringify(it.o), it); const I = [...da.values()], hole = GBENTWURF.bauten(I, GBKARTEN.doy()); let gleich = 0, seite = 0;
              for (const [i, it] of I.entries()) for (const k of [0, 1]) { const B = await hole(i, k); if (!B) { seite++; continue; } const x = JSON.stringify(B, flach), y = JSON.stringify(GBBAU.build(it.typ, it.o), flach); if (x === y) gleich++; else { let j = 0; while (x[j] === y[j]) j++; F[it.typ] = x.slice(j - 50, j + 50) + ' || ' + y.slice(j - 50, j + 50); } } window.__G = { A, gleich, seite, F }; })().catch(e => { window.__G = { A: [], F: { fehler: String(e.stack) } }; }); 0"""); t0 = time.time()
            while time.time() - t0 < 300 and not pg.evaluate('!!window.__G'): pg.wait_for_timeout(1000)
            G = J('window.__G') or {'A': [], 'F': {'': 'no answer'}}; print('   the ten gardens beside the page and on it:', G['A'], '\n   their things: the same', G.get('gleich'), ', built on the page', G.get('seite'), ', others', json.dumps(G['F'])[:1500], flush=True)
            ck('the ten finished gardens are the same, drawn beside the page or on it', len(G['A']) >= 10 and all(x[1] for x in G['A']) and G['A'][-1][2] >= 10, str([x for x in G['A'] if not x[1]])[:600]); ck('… and all their things', not G['F'] and G.get('gleich', 0) > 250, str(list(G['F'])[:8])); ck.errors(errs)
    finally: q.terminate()

if 'zahlen' in WAS or 'wer' in WAS:
    errs = []
    with lib.browser() as b:
        pg = seite(b, port, errs)
        if 'wer' in WAS:
            pg.evaluate("GAME.view(6.5, 9.5, KERN.ground(6.5, 9.5) + 1.62, 215, -4); GAME.step(0.3); 0"); wer(pg, 'between the houses, on foot')
            pg.evaluate("GAME.view(-6, -12, KERN.ground(-6, -12) + 1.62, 40, -4); GAME.step(0.3); 0"); wer(pg, 'over the meadow, on foot')
            pg.evaluate("KERN.scenario('gartenbau').run(); GG.ansicht('vogel', { ganz: true }); GAME.step(0.5); 0"); wer(pg, 'the planner from above')
            pg.evaluate("GGFERTIG.zeige('familiengarten'); 0"); t0 = time.time(); pg.wait_for_timeout(2000) # (v26-fluss)
            while time.time() - t0 < 200 and pg.evaluate('!!GGFERTIG.stand.laeuft'): pg.wait_for_timeout(1000)
            pg.wait_for_timeout(9000); pg.evaluate("for (let i = 0; i < 12; i++) GAME.step(0.2); 0"); L = wer(pg, 'a finished garden from above'); print('   INSTANZEN', pg.evaluate('JSON.stringify([window.INSTANZEN && INSTANZEN.S, FERN.S && FERN.S.n, FERN.S && FERN.S.nIn])'), flush=True)
            # (v26-fluss: „höchstens 450 Zeichenaufrufe im üblichen Blick“ – the picture itself and the passes after it; the sun's shadows are drawn anew only when something changes)
            n = sum(x[0] != 'Schatten' for x in L); ck('a finished garden from above: at most 450 draw calls', n <= 450, f'{n}, with the shadows {len(L)}')
            # the same picture with the kinds drawn cell by cell (render/instanzen.js)
            T = "(() => { const R = GAME.R, f = R.renderBufferDirect, Z = [0, 0]; R.renderBufferDirect = function (c, s, g, m, o, gr) { if (s === GAME.scene && !(o.isInstancedMesh && (!o.count || o._zusammen))) { Z[0]++; Z[1] += Math.round(Math.min(gr ? gr.count : 1e9, g.drawRange.count, g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1)); } return f.call(this, c, s, g, m, o, gr); }; try { GAME.shot(); } finally { R.renderBufferDirect = f; } return Z; })()"
            pg.evaluate('window.FREEZE = true; 0'); pg.wait_for_timeout(400); a = json.loads(pg.evaluate(f'JSON.stringify({T})')); pg.evaluate('INSTANZEN.schalte(false); GAME.shot(); 0'); z = json.loads(pg.evaluate(f'JSON.stringify({T})')); pg.evaluate('INSTANZEN.schalte(true); window.FREEZE = false; 0')
            ck('trees of a kind in one call: every one of them drawn once, in fewer calls (the forests far away also behind one\'s back: at most 24 000 triangles a kind)', 0 <= a[1] - z[1] < 60000 and a[0] < z[0] - 30, f'{a} together, {z} cell by cell'); pg.evaluate('GBAU.exit(); 0')
            # (v59: the finished garden goes again – it stood in „the usual view“ of the numbers below, 59 things more at the gate: 484 calls and 2.7 million triangles with it, 376 and 2.1 without)
            pg.evaluate('GBAU.draftClear(GBAU.state.entw.cur); for (let i = 0; i < 12; i++) GAME.step(0.2); 0'); ck('the finished garden is gone before the usual view is measured', pg.evaluate('GBAU.state.items.length') == 0)
        if 'zahlen' in WAS:
            e = messen(pg, ALLE, 4, 1.5, True); json.dump(e, open(os.path.join(OUT, 'zahlen.json'), 'w'), indent=1); tafel('this state', e); O = {o['ort']: o for o in e['orte'] if 'bewegt' in o}
            for k in ('tor', 'garten', 'wiese', 'planer'):
                a, d = O[k]['bewegt']['aufrufe']['p50'], O[k]['bewegt']['dreiecke']['p50']; ck(f'{k}: at most 450 draw calls and 2.2 million triangles', a <= 450 and d <= 2.2e6, f'{a}, {d / 1e6:.2f} million')
            L = [x for x in e['lang'] if 'ankunft' not in x[2] and 'dazwischen' not in x[2]]; ck('once there, no piece of work over 50 ms', not L, str(L[:8]))
            ck('every situation measured', len(O) == len(ALLE) and not e['fehler'], str(e['fehler'])[:300])
    ck.errors(errs)

if 'vergleich' in WAS:
    Q, ZU = [], {}
    for nr, z in enumerate([z.split()[:2] for z in open(os.path.join(V3, 'extra', 'natur-fluss', 'basis.txt')) if z.strip() and not z.startswith('#')]):
        name, sha = z; W = '/tmp/fluss_' + sha[:9]
        if not os.path.isdir(os.path.join(W, 'viz3')):
            lib.stand(sha)
            subprocess.run(['git', '-C', ROOT, 'worktree', 'add', '-q', '--detach', W, sha], check=True)
        if not os.path.exists(os.path.join(W, 'viz3', 'node_modules')): os.symlink(os.path.realpath(os.path.join(V3, 'node_modules')), os.path.join(W, 'viz3', 'node_modules'))
        dist_daneben(os.path.join(W, 'viz3', 'dist'))
        r = subprocess.run([sys.executable, 'build.py', '--fast', '--min'], cwd=os.path.join(W, 'viz3'), capture_output=True, text=True); print((r.stdout or r.stderr).strip()[-160:]); ck(f'the build {name}', r.returncode == 0, sha[:9])
        Q.append(server(port + 2 + nr, os.path.join(W, 'viz3', 'dist'))); ZU[name] = port + 2 + nr
    ZU['jetzt'] = port; ERG = {}
    try:
        for name, p in ZU.items():
            errs = []
            with lib.browser() as b:
                pg = seite(b, p, errs); e = messen(pg, ALLE, 4, 1.5, True); ERG[name] = e; tafel(name, e)
            ck(f'{name}: measured', sum('bewegt' in o for o in e['orte']) >= 10, str(e.get('fehler'))[:400] + ' ' + ' | '.join(x for x in errs if x.startswith('PAGEERR'))[:300])
        json.dump(ERG, open(os.path.join(OUT, 'vergleich.json'), 'w'), indent=1)
        W = lambda n, o, f: next((f(x) for x in ERG[n]['orte'] if x['ort'] == o and 'bewegt' in x), None); S = lambda v, d=0: '     –' if v is None else f'{v:6.{d}f}'
        for was, f, d in (('draw calls', lambda x: x['bewegt']['aufrufe']['p50'], 0), ('million triangles', lambda x: x['bewegt']['dreiecke']['p50'] / 1e6, 2), ("the page's ms a picture", lambda x: x['bewegt']['seite']['mittel'], 1), ('95 % of them', lambda x: x['bewegt']['seite']['p95'], 1),
                          ('longest piece of work, moving and standing', lambda x: max(x['bewegt']['lang']['max'], x['still']['lang']['max']), 0), ('longest on arriving', lambda x: x['ankunft']['lang']['max'], 0), ('MB of scripts', lambda x: x['speicher']['js'] or 0, 0), ('textures', lambda x: x['speicher']['texturen'], 0)):
            print(f'\n== {was}\n   ' + ' ' * 13 + ''.join(f'{n:>9s}' for n in ERG))
            for o in ALLE: print(f'   {o:13s}' + ''.join('   ' + S(W(n, o, f), d) for n in ERG))
    finally:
        for q in Q: q.terminate()

if 'bilder' in WAS or 'oben' in WAS:
    NUR = 'bilder' not in WAS # (oben: only the view from above, only „mittel“ – ten minutes instead of thirty)
    name, sha = [z.split()[:2] for z in open(os.path.join(V3, 'extra', 'natur-fluss', 'basis.txt')) if z.strip() and not z.startswith('#')][-1]; W = '/tmp/fluss_' + sha[:9]
    if not os.path.isdir(os.path.join(W, 'viz3')):
        lib.stand(sha); subprocess.run(['git', '-C', ROOT, 'worktree', 'add', '-q', '--detach', W, sha], check=True)
    if not os.path.exists(os.path.join(W, 'viz3', 'node_modules')): os.symlink(os.path.realpath(os.path.join(V3, 'node_modules')), os.path.join(W, 'viz3', 'node_modules'))
    dist_daneben(os.path.join(W, 'viz3', 'dist')); r = subprocess.run([sys.executable, 'build.py', '--fast', '--min'], cwd=os.path.join(W, 'viz3'), capture_output=True, text=True); ck(f'the build {name}', r.returncode == 0, (r.stderr or '')[-200:])
    q = server(port + 2, os.path.join(W, 'viz3', 'dist')); B = {}
    # (the same luck for both: what stands about by chance stands in the same places)
    WUERFEL = "(() => { let s = 7; Math.random = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; })(); 0"
    ORTE_B = (('garten', "GAME.view(6.5, 9.5, KERN.ground(6.5, 9.5) + 1.62, 215, -4)"), ('wiese', "GAME.view(-6, -12, KERN.ground(-6, -12) + 1.62, 40, -4)"), ('bungalow', "GAME.go('bungalow')"), ('abend', "CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 1300; DN.update(true); GAME.view(6.5, 9.5, KERN.ground(6.5, 9.5) + 1.62, 215, -4)"),
              ('vogel', "CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 840; DN.update(true); KERN.scenario('gartenbau').run(); GG.ansicht('vogel', { ganz: true })"))
    STUFEN = ('mittel',) if NUR else ('schnell', 'mittel'); ORTE_B = ORTE_B[-1:] if NUR else ORTE_B
    try:
        for tier in STUFEN:
            for st, p in ((name, port + 2), ('jetzt', port)):
                errs = []
                with lib.browser() as b:
                    pg = seite(b, p, errs, tier); pg.evaluate('window.FREEZE = true; ' + WUERFEL)
                    for ort, js in ORTE_B:
                        pg.evaluate(js + '; for (let i = 0; i < 12; i++) GAME.step(0.05); 0'); pg.wait_for_timeout(2500); pg.evaluate('for (let i = 0; i < 6; i++) GAME.step(0.05); GAME.shot(); 0')
                        d = pg.evaluate("(() => { GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/png'); })()"); B[(tier, ort, st)] = d; lib.shot(pg, OUT, f'{tier}_{ort}_{st}')
                ck(f'{st}, {tier}: no uncaught page errors', not [x for x in errs if x.startswith('PAGEERR')], str(errs[:2])[:300])
        with lib.browser() as b:
            pg = b.new_page()
            for tier in STUFEN:
                for ort, _ in ORTE_B:
                    z = pg.evaluate("""async ([a, b]) => { const L = async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); return [c, x.getImageData(0, 0, i.width, i.height)]; };
                      const [ca, A] = await L(a), [, C] = await L(b); if (A.width !== C.width || A.height !== C.height) return null; let n = 0, m = 0, su = 0; const D = new ImageData(A.width, A.height); for (let i = 0; i < A.data.length; i += 4) { const d = Math.max(Math.abs(A.data[i] - C.data[i]), Math.abs(A.data[i + 1] - C.data[i + 1]), Math.abs(A.data[i + 2] - C.data[i + 2]));
                      if (d > 12) n++; m = Math.max(m, d); su += A.data[i + 1] - C.data[i + 1]; D.data[i] = D.data[i + 1] = D.data[i + 2] = Math.min(255, d * 4); D.data[i + 3] = 255; } ca.getContext('2d').putImageData(D, 0, 0);
                      let fleck = [0, 0, 0]; const K = 24, W = A.width, H = A.height; for (let y = 0; y + K <= H; y += K / 2) for (let x = 0; x + K <= W; x += K / 2) { const s = [0, 0, 0]; for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) for (let c = 0; c < 3; c++) { const q = 4 * ((y + j) * W + x + i) + c; s[c] += A.data[q] - C.data[q]; } const d = Math.max(...s.map(Math.abs)) / (K * K); if (d > fleck[0]) fleck = [Math.round(d), x, y]; }
                      return [n / (A.data.length / 4), m, su / (A.data.length / 4), ca.toDataURL('image/jpeg', 0.8), fleck]; }""", [B[(tier, ort, name)], B[(tier, ort, 'jetzt')]])
                    if z is None: ck(f'{tier}, {ort}: the same size', False); continue
                    import base64; open(os.path.join(OUT, f'{tier}_{ort}_unterschied.jpg'), 'wb').write(base64.b64decode(z[3].split(',')[1]))
                    # (wind, water, birds and clouds never stand in quite the same place: a few hundredths; the light over all must be the same)
                    # (V26: from above two houses had lost their walls – a quarter of a percent of the points, but 30 to 50 of 255 in one spot; whatever moves stays under 15)
                    if ort == 'vogel': ck(f'{tier}, {ort}: no spot of it has another colour, every house its walls', z[4][0] <= 20, f'at most {z[4][0]} of 255 over 24 x 24 points, at {z[4][1:]}')
                    ck(f'{tier}, {ort}: the same picture', z[0] < 0.08 and abs(z[2]) < 1.0, f'{z[0] * 100:.2f} % of the points differ by more than 12 of 255 (most {z[1]}), mean brightness {z[2]:+.2f}')
    finally: q.terminate()

if 'profil' in WAS:
    klar = os.path.join(V3, 'dist_klar'); dist_daneben(klar)
    r = subprocess.run([sys.executable, 'build.py', '--fast'], cwd=V3, env=dict(os.environ, DIST='dist_klar'), capture_output=True, text=True); print((r.stdout or r.stderr).strip()[-160:]); ck('readable build', r.returncode == 0)
    q = server(port + 1, klar); errs = []
    try:
        with lib.browser() as b:
            pg = seite(b, port + 1, errs); cdp = pg.context.new_cdp_session(pg); cdp.send('Performance.enable'); cdp.send('Profiler.enable'); cdp.send('Profiler.setSamplingInterval', {'interval': 500})
            for name, orte in (('on foot, from the gate and round about', ['tor', 'garten']), ('the planner from above', ['planer']), ('a finished garden, on foot and in the evening', ['fertig_vogel', 'fertig_fuss', 'fertig_abend'])):
                pg.evaluate("window.__L = []; window.__O && __O.disconnect(); window.__O = new PerformanceObserver(l => { for (const e of l.getEntries()) __L.push([e.startTime, e.duration]); }); __O.observe({ type: 'longtask' }); 0")
                cdp.send('Profiler.start'); a = pg.evaluate('performance.now()'); e = messen(pg, orte, 6, 2, True); z = pg.evaluate('performance.now()'); pg.wait_for_timeout(300)
                P = cdp.send('Profiler.stop')['profile']; nav = {x['name']: x['value'] for x in cdp.send('Performance.getMetrics')['metrics']}['NavigationStart']; tafel(name, e)
                L = sorted(json.loads(pg.evaluate('JSON.stringify(__L)')), key=lambda x: -x[1])[:8]; print(f'\n== {name}: where the time goes'); profil_auswerten(P, nav, os.path.join(klar, 'index.html'), a, z, L); BAEUME()
        ck('measured under the profiler', True); ck.errors(errs)
    finally: q.terminate()
ck.done()
