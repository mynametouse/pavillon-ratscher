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
WEB = '?bauphase=0&lage=echt&tex2=0'   # what the website shows (localhost has other defaults: finished pavilion, drawn place, KTX2)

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

def lade(p, query=WEB, bremse=None, prof=False, tier=None, warm=False, nach=0):
    """One load to the end; returns the sections (s), LADEZEIT's numbers when the build has them, the files, errors, the CPU profile."""
    with lib.browser() as b:
        errs = []; pg = lib.page(b, 1280, 631, errs, tier=tier)
        pg.add_init_script("try { performance.setResourceTimingBufferSize(4000); window.__LT = []; new PerformanceObserver(l => { for (const e of l.getEntries()) __LT.push([Math.round(e.startTime), Math.round(e.duration)]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}")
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
        fertig = True
        try: pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=1200000, polling=500)
        except Exception as e: fertig = False; errs.append('PAGEERR not loaded: ' + str(e)[:200])
        wand = time.time() - t0; r = {'wand': round(wand, 1), 'fertig': fertig}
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
        r['errs'] = [e for e in errs if 'Texture marked' not in e]
    return r

# the sections out of the load log's steps – the same for a build with and without LADEZEIT (seconds since the page was asked for)
ARTEN = [('Dateien', r'^Dateien|^Modell wird geladen'), ('Aufbau', r'^Aufbau 1/'), ('Shader', r'Shader'), ('Texturen', r'Texturen \d+ von'), ('erstes Bild', r'erstes Bild'), ('fertig', r'^fertig')]
def abschnitte(r):
    t0 = r['log']['t0']; seen = {}
    for t, x in r['log']['steps']:
        for n, p in ARTEN:
            if n not in seen and re.search(p, x): seen[n] = (t0 + t) / 1000
    o = {'Seite und Code': t0 / 1000}; k = [('Module und Dateien', t0 / 1000)] + [(n, seen[n]) for n, _ in ARTEN[1:] if n in seen]
    for i in range(len(k) - 1): o[k[i][0]] = k[i + 1][1] - k[i][1]
    o['gesamt'] = seen.get('fertig', r['wand']); return {a: round(b, 1) for a, b in o.items()}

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
    r = lade(port); json.dump({k: v for k, v in r.items() if k != 'profil'}, open(os.path.join(OUT, 'start.json'), 'w'))
    print('\n'.join(r['lz']['z']) if r['lz'] else 'no LADEZEIT'); print(abschnitte(r), r['info']); zeige_dateien(r, r['lz'] and r['lz']['e'])
    ck('the start says where its time went', r['lz'] and len(r['lz']['w']['module']) > 400 and len(r['lz']['w']['bau']) > 30 and any(a['name'] == 'Dateien' for a in r['lz']['w']['abschnitte']), f"{len(r['lz']['w']['module'])} modules, {len(r['lz']['w']['bau'])} callbacks")
    ck('the page opens', r['fertig'], f"{r['wand']} s"); ck.errors(r['errs'])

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
    sha = open(os.path.join(V3, 'extra', 'natur-laden', 'basis.txt')).read().split()[0]; W = '/tmp/laden_basis'
    if not os.path.isdir(os.path.join(W, 'viz3')):
        subprocess.run(['git', '-C', ROOT, 'fetch', '-q', '--depth', '1', 'origin', sha], check=False)
        subprocess.run(['git', '-C', ROOT, 'worktree', 'add', '-q', '--detach', W, sha], check=True)
    if not os.path.exists(os.path.join(W, 'viz3', 'node_modules')): os.symlink(os.path.realpath(os.path.join(V3, 'node_modules')), os.path.join(W, 'viz3', 'node_modules'))
    dist_daneben(os.path.join(W, 'viz3', 'dist'))
    b = subprocess.run([sys.executable, 'build.py', '--fast', '--min'], cwd=os.path.join(W, 'viz3'), capture_output=True, text=True)
    print((b.stdout or b.stderr).strip()[-200:]); ck('the build before', b.returncode == 0, sha[:9])
    q = server(port + 2, os.path.join(W, 'viz3', 'dist'))
    ZU = {'vorher': port + 2, 'nachher': port}; LAGEN = [('schnell', None, 3), ('wie zu Hause', {'ms': 30, 'mbit': 50, 'cpu': 2.5}, 2)]
    try:
        lade(ZU['vorher'])   # the first browser of a machine is several seconds slower, whatever it loads
        for lage, bremse, n in LAGEN:
            R = {k: [] for k in ZU}
            for i in range(n):
                for k in (list(ZU) if i % 2 == 0 else list(ZU)[::-1]):
                    r = lade(ZU[k], bremse=bremse, nach=12); a = abschnitte(r); R[k].append((a, r)); print(f"{lage:12s} {k:8s} {a} files {len(r['files'])} {r['info']} then {r['danach']}", flush=True)
                    ck(f'{lage} {k} {i + 1}: opens without errors', r['fertig'] and not [e for e in r['errs'] if e.startswith('PAGEERR')], ' | '.join(r['errs'][:2])[:200])
            names = []
            for k in ZU:
                for a, _ in R[k]: names += [x for x in a if x not in names]
            print(f'\n== {lage}: median of {n} loads each, seconds')
            for x in names:
                v = {k: statistics.median([a.get(x, 0) for a, _ in R[k]]) for k in ZU}
                print(f"   {x:22s} vorher {v['vorher']:6.1f}   nachher {v['nachher']:6.1f}   {v['nachher'] - v['vorher']:+6.1f}")
            for x in ('n', 'ms', 'max'):
                v = {k: statistics.median([r['danach'][x] for _, r in R[k]]) for k in ZU}; print(f"   the 12 s after it opened, long tasks {x:4s} vorher {v['vorher']:6.0f}   nachher {v['nachher']:6.0f}")
            mb = {k: sum(f[3] for f in R[k][0][1]['files'] if f[1] < R[k][0][0]['gesamt'] * 1000) / 1e6 for k in ZU}
            print(f"   files until the end: vorher {mb['vorher']:.1f} MB, nachher {mb['nachher']:.1f} MB")
            json.dump({k: [(a, {q: w for q, w in r.items() if q != 'profil'}) for a, r in v] for k, v in R.items()}, open(os.path.join(OUT, 'vergleich_' + lage.replace(' ', '_') + '.json'), 'w'))
    finally: q.terminate()
ck.done()
