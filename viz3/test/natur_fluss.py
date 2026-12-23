# natur-fluss: does it run smoothly (docs/features/natur-fluss.md)? What a picture costs the page and the graphics – counted with the very script the laptop is
# measured with (tools/pruef/fluss_laptop.js), at the laptop's window, tier „mittel“, the graphics card's name as on the laptop.
#   python3 viz3/test/natur_fluss.py <port> [laptop|zahlen|vergleich|profil|wer]      (several with commas; default zahlen)
# laptop      the script as it is pasted on the laptop, short: one JSON, everything put back, no errors (here the processor draws – its times say nothing)
# zahlen      this state, with the graphics' drawing commands empty: draw calls, triangles, the page's own time per picture, pieces of work over 50 ms, in
#             fourteen situations; the budget: 450 calls, 2.2 million triangles in the usual view, nothing over 50 ms once the garden is open
# vergleich   the same for the states in viz3/extra/natur-fluss/basis.txt („name commit“ a line) and this one, side by side on one machine
# profil      a readable build under Chrome's CPU profiler: which functions a picture's time goes to, and what the pieces over 50 ms were
# wer         which things make the draw calls and the triangles, in the usual view: by material and by what they belong to
import sys, os, json, time, re, subprocess, collections, bisect, socket
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import lib
port = int(sys.argv[1]); WAS = (sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] else 'zahlen').split(',')
ck = lib.Checks('natur_fluss' + ('' if WAS == ['zahlen'] else '_' + WAS[0])); OUT = lib.out('natur_fluss'); ROOT = lib.ROOT; V3 = os.path.join(ROOT, 'viz3')
MESS = open(os.path.join(ROOT, 'tools', 'pruef', 'fluss_laptop.js'), encoding='utf-8').read()
WEB = '?bauphase=0&lage=echt&tex2=0'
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
    fertig_vogel: { name: 'fertiger Garten im Planer', hin: () => { planer(true); if (window.GGFERTIG) GGFERTIG.zeige('familiengarten'); else idee({ themen: { familie: 1, natur: 0.6 }, seed: 3, zeit: 60000 }); }, ruhe: 7000, bewege: dreh(50) },
    fertig_fuss: { name: 'fertiger Garten zu Fuß', hin: () => { planer(false); fuss(); }, ruhe: 1500, bewege: dreh(60) },
    fertig_abend: { name: 'fertiger Garten am Abend mit Lichtern', hin: () => { uhr(1300); fuss(); }, ruhe: 2000, bewege: dreh(60), weg: () => { uhr(840); leeren(); } },
    regen: { name: 'Regen im Garten', hin: () => { WETTER.preset('regen'); WETTER.snap && WETTER.snap(); garten(); }, ruhe: 2000, bewege: dreh(60), weg: () => WETTER.preset(null) },
    winter: { name: 'Schnee im Januar', hin: () => { WETTER.preset(WETTER.data && WETTER.data.PRESETS.verschneit ? 'verschneit' : 'schnee'); WETTER.snap && WETTER.snap(); LAUBJAHR.setze(20); garten(); }, ruhe: 2500, bewege: dreh(60), weg: () => { WETTER.preset(null); LAUBJAHR.setze(); } },
  } }); })(); 0"""
ALLE = ['tor', 'garten', 'bungalow', 'wiese', 'abend', 'regen', 'winter', 'planer', 'plan', 'stil_vogel', 'stil_fuss', 'stil_abend', 'fertig_vogel', 'fertig_fuss', 'fertig_abend']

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

def seite(b, p, errs, tier='mittel', query=WEB):
    """the page at the laptop's size, opened, the clock at two in the afternoon and standing"""
    c = b.new_context(viewport={'width': 1280, 'height': 631}, device_scale_factor=1.5); pg = c.new_page(); lib.preset(pg, tier); pg.add_init_script(GPU)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    pg.goto(f'http://localhost:{p}/index.html{query}', timeout=300000, wait_until='domcontentloaded')
    pg.wait_for_function("window.GAME && GAME.loaded && GAME.loaded()", timeout=1200000, polling=1000)
    pg.evaluate("window.MODUS && MODUS.choosing && MODUS.close(); if (window.DN && !DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 840; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true); 0")
    return pg

def messen(pg, orte, sek, still, leer, ankunft=1.5):
    pg.evaluate(MEHR); pg.evaluate(f"Object.assign(FLUSS_OPT, {{ orte: {json.dumps(orte)}, sek: {sek}, still: {still}, ankunft: {ankunft}, leer: {json.dumps(leer)} }}); 0")
    print('  ', pg.evaluate(MESS), flush=True); t0 = time.time(); alt = ''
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
    if e.get('fehler'): print('   faults:', e['fehler'][:8])

# ---- which things make the calls: one picture, every draw written down with its material and the thing it belongs to
WER = r"""() => { const R = GAME.R, rbd = R.renderBufferDirect, L = [], scn = GAME.scene;
  const wem = o => { const n = []; for (let q = o; q && q !== scn; q = q.parent) if (q.name) n.push(q.name.replace(/[-_ ]?\d+(_\d+)*$/g, '#')); return n.length ? n[n.length - 1] + (n.length > 1 ? ' > ' + n[0] : '') : '(ohne Namen) ' + (o.geometry && o.geometry.type || ''); };
  R.renderBufferDirect = function (camera, scene, g, m, o, gr) { const n = g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0, c = Math.min(gr ? gr.count : n, g.drawRange.count) / 3 * (o.isInstancedMesh ? o.count : 1);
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
    print(f'   {summe:.0f} ms of work in {bis - von:.0f} ms')
    print('   self:  ' + '\n          '.join(f'{v:7.0f} {k}' for k, v in self_.most_common(40)))
    print('   whole: ' + '\n          '.join(f'{v:7.0f} {k}' for k, v in ganz.most_common(60) if not k.startswith(('(root)', '(program)'))))
    for (a, l), c in zip(lang, stk): print(f'   piece of {l:.0f} ms at {a - von:.0f}: ' + ' | '.join(f'{v:.0f} {k}' for k, v in c.most_common(16) if not k.startswith('(root)')))

STAND = "JSON.stringify([GAME.P.mode, GAME.P.x, GAME.P.y, GAME.P.yaw, Math.round(CLOCK.t % 1440), GBAU.on, GBAU.state.items.length, requestAnimationFrame.toString().length, GAME.R.info.autoReset])"
if 'laptop' in WAS:
    errs = []
    with lib.browser() as b:
        pg = seite(b, port, errs); vor = pg.evaluate(STAND)
        e = messen(pg, ['tor', 'garten', 'bungalow', 'wiese', 'abend', 'planer'], 5, 2, False, 2); json.dump(e, open(os.path.join(OUT, 'laptop.json'), 'w'), indent=1); tafel('as on the laptop (software graphics: the times say nothing)', e)
        nach = pg.evaluate(STAND)
        ck('the measuring script gives one JSON with six places', len(e['orte']) == 6 and all('bewegt' in o and o['bewegt']['aufrufe']['p50'] > 0 for o in e['orte']), json.dumps([o['ort'] for o in e['orte']]) + ' ' + str(e.get('fehler')))
        ck('… with the machine, the start and the memory', e['rechner']['kerne'] and e['start']['fertig'] and e['start']['aufbau'] and e['orte'][0]['speicher']['js'], json.dumps(e['start'])[:400])
        ck('… and puts everything back', vor == nach, f'{vor} → {nach}'); ck('… without a fault', not e['fehler'], str(e['fehler'])); ck('one can read it in 20 kB', len(json.dumps(e)) < 20000, str(len(json.dumps(e))))
        x = pg.evaluate("(() => new Promise(r => { const f = GAME.R.info.render.frame; GAME.P.yaw += 5; GAME.render(); setTimeout(() => r(GAME.R.info.render.frame - f), 6000); }))()"); ck('the garden runs on afterwards', x > 0, str(x))
    ck.errors(errs)

if 'zahlen' in WAS or 'wer' in WAS:
    errs = []
    with lib.browser() as b:
        pg = seite(b, port, errs)
        if 'wer' in WAS:
            pg.evaluate("GAME.view(6.5, 9.5, KERN.ground(6.5, 9.5) + 1.62, 215, -4); GAME.step(0.3); 0"); wer(pg, 'between the houses, on foot')
            pg.evaluate("GAME.view(-6, -12, KERN.ground(-6, -12) + 1.62, 40, -4); GAME.step(0.3); 0"); wer(pg, 'over the meadow, on foot')
            pg.evaluate("KERN.scenario('gartenbau').run(); GG.ansicht('vogel', { ganz: true }); GAME.step(0.5); 0"); wer(pg, 'the planner from above'); pg.evaluate('GBAU.exit(); 0')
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
            subprocess.run(['git', '-C', ROOT, 'fetch', '-q', '--depth', '1', 'origin', sha], check=False)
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
                L = sorted(json.loads(pg.evaluate('JSON.stringify(__L)')), key=lambda x: -x[1])[:8]; print(f'\n== {name}: where the time goes'); profil_auswerten(P, nav, os.path.join(klar, 'index.html'), a, z, L)
        ck('measured under the profiler', True); ck.errors(errs)
    finally: q.terminate()
ck.done()
