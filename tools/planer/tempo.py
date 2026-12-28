#!/usr/bin/env python3
"""tempo.py – what the 3D garden costs, counted so that it holds on a machine without a graphics card too (docs/planer/tempo.md).

    python3 tools/planer/tempo.py                              the three invented gardens: start and pictures, a table, out/planer_tempo/stand.json
    python3 tools/planer/tempo.py hang dorf weimar             … these only; dorf is an invented village (tempo_dorf.py), weimar, potsdam … are public places, their packet is fetched once (ORTE)
        --gegen out/planer_tempo/vorher.json     beside an earlier state, with the differences        --aus <file>   where to
        --orte vogel,fuss                        only these places (tempo_orte.js)                      --kurz         the start only
        --wer                                    which things and materials draw, at each place         --programme    the shader programs one by one, the largest textures
        --bilder <folder>                        … and the same places as pictures (drawn by the processor: about a minute a garden)
        --dist <folder>                          another build (default viz3/dist)

Per garden: files and megabytes until the first picture (text packed, as GitHub's pages send it), how long the page itself works until then and in which modules, shader programs,
textures, targets and buffers on the card; per place: draw calls and triangles of a moving picture and of the one that stands, the page's own milliseconds per picture.
The card's name, its programs made beside the page and the quality „mittel“ are those of the office laptop (Dell Latitude 7290, window 1280 × 631 at 150 %); nothing is drawn
while it counts. Seconds and milliseconds are this machine's and only good for comparing.
"""
import sys, os, json, time, gzip, re, socket, subprocess, argparse, collections, base64
HIER = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(os.path.join(HIER, '..', '..'))
sys.path[:0] = [HIER, os.path.join(ROOT, 'viz3', 'test')]; import lib
import tempo_dorf
BEISPIELE = ['eben', 'hang', 'l-form']
# public places (viz3/planer/probe/daten.js ORTE): nobody's home
ORTE = {'schwetzingen': 'bw', 'muenchen': 'by', 'berlin': 'be', 'potsdam': 'bb', 'bremen': 'hb', 'hamburg': 'hh', 'kassel': 'he', 'schwerin': 'mv', 'hannover': 'ni', 'bruehl': 'nw', 'trier': 'rp',
        'saarbruecken': 'sl', 'dresden': 'sn', 'woerlitz': 'st', 'eutin': 'sh', 'weimar': (50.9757, 11.3243)}  # (weimar: a quarter with some 145 houses round about)
VORRAT = os.path.join(ROOT, 'out', 'planer_tempo', 'orte')
lies = lambda p: open(p, encoding='utf8').read()
FLUSS = os.path.join(ROOT, 'tools', 'pruef', 'fluss_laptop.js')
PACK = ('js', 'json', 'html', 'css', 'svg', 'txt')


def wiegt(dist, url, port):
    """what a file weighs on the way: GitHub's pages send text packed"""
    p = os.path.join(dist, url.split(f':{port}/', 1)[-1].split('?')[0].split('#')[0])
    if not os.path.isfile(p): return 0
    q = _W.get(p)
    if q is None: q = _W[p] = len(gzip.compress(open(p, 'rb').read(), 6)) if p.rsplit('.', 1)[-1] in PACK else os.path.getsize(p)
    return q
_W = {}


def server(dist):
    with socket.socket() as s: s.bind(('127.0.0.1', 0)); port = s.getsockname()[1]
    p = subprocess.Popen([sys.executable, os.path.join(ROOT, 'tools', 'csp', 'cspserve.py'), str(port), dist], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for _ in range(100):
        with socket.socket() as s:
            if s.connect_ex(('127.0.0.1', port)) == 0: return p, port
        time.sleep(0.1)
    raise SystemExit('tempo: no test server')


def paket(name, port):
    """the packet of a public place, fetched once by the planner's own reader of the open services (planer/probe/daten.html); dorf: the invented village"""
    if name in ('dorf', 'gross'): return json.dumps(getattr(tempo_dorf, name)(), ensure_ascii=False)
    p = os.path.join(VORRAT, name + '.json')
    if os.path.exists(p): return lies(p)
    from playwright.sync_api import sync_playwright
    proxy = os.environ.get('HTTPS_PROXY'); o = ORTE[name]; frage = f'ort={o}' if isinstance(o, str) else f'lat={o[0]}&lon={o[1]}'
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=lib.ARGS, proxy={'server': proxy, 'bypass': 'localhost,127.0.0.1'} if proxy else None)
        ctx = b.new_context(bypass_csp=True); pg = ctx.new_page(); pg.goto(f'http://localhost:{port}/planer/probe/daten.html?{frage}')
        pg.wait_for_function('window.PROBE_FERTIG || (window.PROBE && window.PROBE.fehler)', timeout=240000); t = pg.evaluate('JSON.stringify(PROBE.paket || null)'); f = pg.evaluate('String((PROBE && PROBE.fehler) || "")'); b.close()
    if t == 'null': raise SystemExit(f'tempo: no packet for {name}: {f}')
    os.makedirs(VORRAT, exist_ok=True)
    with open(p, 'w', encoding='utf8') as g: g.write(t)
    print(f'   packet of {name}: {len(t) // 1000} kB', flush=True)
    return t


def oeffne(b, port, name, errs, leer=True, tier='mittel', frage='&gg', dpr=1.5, vor=''):
    """a garden in the laptop's window, counted from its first request on → (context, page, requests [url, started, done])"""
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}, device_scale_factor=dpr); pg = ctx.new_page()
    raum = 'gp-beispiel-' + name
    pg.add_init_script(f"window.TEMPO_OPT = {json.dumps({'leer': leer} if leer else {'leer': False, 'karte': None, 'programmMs': 0})};" + vor + f"""
      try {{ localStorage.setItem('{raum}-tier', '{tier}'); localStorage.setItem('gp-willkommen', '1'); }} catch (e) {{}}""")
    pg.add_init_script(lies(os.path.join(HIER, 'tempo_zaehler.js')))
    # (how many shader programs there are is read by the page itself in the moment its first picture is done: asked from outside a slow computer has gone on to what comes after it)
    pg.add_init_script("{ let da; Object.defineProperty(window, 'PAV_LOADED', { configurable: true, get: () => da, set(v) { if (v && !da) window.TEMPO_ERSTES = GAME.R.info.programs.length; da = v; } }); }")
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' else None)
    if name not in BEISPIELE:
        t = paket(name, port); ctx.route(f'**/beispiele/{name}.json', lambda r: r.fulfill(body=t, content_type='application/json'))
    netz = []
    pg.on('requestfinished', lambda r: netz.append(r.url))
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel={name}{frage}', wait_until='commit', timeout=60000)
    return ctx, pg, netz


RUHE = "!(window.PROGRAMME && PROGRAMME.S.an && (PROGRAMME.S.rest > 0 || PROGRAMME.S.offen > 0)) && !(window.BILDER && BILDER.offen()) && !(window.LADEBILDER && LADEBILDER.S && LADEBILDER.S.nach > 0) && !(window.HOCH && HOCH.S.wartet > 0) && (!window.DETAIL || DETAIL.ready)"


def art(url, port):
    p = url.split(f':{port}/', 1)[-1].split('?')[0]; t = p.split('/'); return 'planer' if t[0] == 'planer' else t[0]


def start(pg, netz, dist, port):
    """from the first request to the first picture, and what comes after it by itself"""
    pg.wait_for_function('window.PAV_LOADED', timeout=300000, polling=50); bis = [u for u in netz if f':{port}/' in u]
    s = {'sek': round(pg.evaluate('performance.now()') / 1000, 1)}
    s['arbeit'] = pg.evaluate("Math.round(LADEZEIT.S.lang.reduce((q, l) => q + l[1], 0))")
    s['programme'] = pg.evaluate('window.TEMPO_ERSTES ?? GAME.R.info.programs.length'); s['karte'] = pg.evaluate('TEMPO.speicher()'); s['striche'], s['weich'] = pg.evaluate('[TEMPO.striche, Math.round(TEMPO.weich)]')
    pg.wait_for_function("document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=60000)
    w = pg.evaluate('LADEZEIT.werte(900)')
    W = {u: wiegt(dist, u, port) for u in bis}; A = collections.defaultdict(lambda: [0, 0])
    # what the page waits for: everything it had asked for before its last file was there (section „Dateien“) – what is fetched after that keeps nobody waiting
    alle = sum(a['ms'] for a in w['abschnitte'][:[a['name'] for a in w['abschnitte']].index('Dateien') + 1]); frueh = pg.evaluate("t => performance.getEntriesByType('resource').filter(e => e.startTime < t).map(e => e.name)", alle)
    F = {u: wiegt(dist, u, port) for u in {*frueh, *(u for u in bis if 'garten.html' in u)} if f':{port}/' in u}; s['warten'] = {'dateien': len(F), 'mb': round(sum(F.values()) / 1e6, 2), 'groesste': [[u.split(f':{port}/', 1)[-1].split('?')[0], round(n / 1e6, 2)] for u, n in sorted(F.items(), key=lambda q: -q[1])[:40]]}
    for u, n in W.items(): a = A[art(u, port)]; a[0] += 1; a[1] += n
    s.update(dateien=len(W), mb=round(sum(W.values()) / 1e6, 2), arten={k: [v[0], round(v[1] / 1e6, 2)] for k, v in sorted(A.items(), key=lambda q: -q[1][1])},
             groesste=[[u.split(f':{port}/', 1)[-1].split('?')[0], round(n / 1e6, 2)] for u, n in sorted(W.items(), key=lambda q: -q[1])[:40]],
             abschnitte=[[a['name'], a['ms'], a['arbeit']] for a in w['abschnitte']], moduleSumme=w['moduleSumme'], module=[m for m in w['module'] if m[1] >= 5], bau=[m for m in w['bau'] if m[1] >= 5])
    try: pg.wait_for_function(RUHE, timeout=180000, polling=500)
    except Exception: print('   note: still loading after three minutes:', pg.evaluate("JSON.stringify([PROGRAMME.S, BILDER.offen()])"), flush=True)
    pg.wait_for_timeout(1500); spaet = [u for u in netz if f':{port}/' in u and u not in W]
    s['spaeter'] = {'dateien': len(set(spaet)), 'mb': round(sum(wiegt(dist, u, port) for u in set(spaet)) / 1e6, 2)}
    s['programmeGanz'] = pg.evaluate('GAME.R.info.programs.length'); s['karteGanz'] = pg.evaluate('TEMPO.speicher()')
    s['heap'] = pg.evaluate('performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0')
    s['szene'] = pg.evaluate("(() => { let n = 0, m = 0, d = 0, sicht = 0; GAME.scene.traverse(o => { n++; if (o.isMesh) m++; }); GAME.scene.traverseVisible(o => { sicht++; }); return { dinge: n, netze: m, sichtbar: sicht }; })()")
    return s


def tagstill(pg):
    pg.evaluate("window.MODUS && MODUS.choosing && MODUS.close(); if (window.DN && !DN.active) GAME.setMode('auto'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 840; CLOCK.setRate && CLOCK.setRate('stop'); DN.update(true); 0")


def bilder_zaehlen(pg, orte, sek=2.5, still=1.2):
    """moving and standing at every place, with the script the laptop is measured with (tools/pruef/fluss_laptop.js)"""
    pg.evaluate(lies(os.path.join(HIER, 'tempo_orte.js'))); tagstill(pg)
    pg.evaluate(f"Object.assign(FLUSS_OPT, {{ orte: {json.dumps(orte)}, sek: {sek}, still: {still}, ankunft: 1, leer: false, trotzdem: true }}); 0")
    pg.evaluate(lies(FLUSS)); t0 = time.time(); alt = ''
    while time.time() - t0 < 900:
        pg.wait_for_timeout(700); l, s = pg.evaluate('[FLUSS.laeuft, FLUSS.stand]')
        if s != alt: alt = s; print('     ', round(time.time() - t0), 's', s, flush=True)
        if not l: break
    e = pg.evaluate('FLUSS.ergebnis'); aus = {}
    for o in e['orte']:
        if 'bewegt' not in o: aus[o['ort']] = None; continue
        b, s = o['bewegt'], o['still']
        aus[o['ort']] = {'aufrufe': b['aufrufe']['p50'], 'aufrufeMax': b['aufrufe']['max'], 'dreiecke': b['dreiecke']['p50'], 'dreieckeMax': b['dreiecke']['max'], 'stillAufrufe': s['aufrufe']['max'], 'stillDreiecke': s['dreiecke']['max'],
                         'ms': b['seite']['mittel'], 'ms95': b['seite']['p95'], 'zeichnen': b['zeichnen'], 'lang': [b['lang']['n'], b['lang']['max']], 'ankunft': [o['ankunft']['lang']['n'], o['ankunft']['lang']['max']],
                         'programme': o['speicher']['programme'], 'neu': o.get('neu') or [], 'takte': o['takte'], 'heap': o['speicher']['js'], 'texturen': o['speicher']['texturen']}
    return aus, e.get('fehler') or []


def wer(pg, was):
    L = pg.evaluate('TEMPO_WER()'); aus = {}
    for a in ('Bild', 'Schatten', 'Durchgang'):
        T = [x for x in L if x[0] == a]; aus[a] = [len(T), sum(x[3] for x in T)]
        print(f'   {was}, {a}: {len(T)} calls, {sum(x[3] for x in T) / 1e6:.2f} million triangles')
        for n, i in (('thing', 1), ('material', 2)):
            C = collections.defaultdict(lambda: [0, 0])
            for x in T: C[x[i]][0] += 1; C[x[i]][1] += x[3]
            if a != 'Durchgang':
                print(f'      by {n}, most triangles: ' + ' · '.join(f'{k} {v[0]}×/{v[1] / 1000:.0f}k' for k, v in sorted(C.items(), key=lambda q: -q[1][1])[:16]))
                print(f'      by {n}, most calls:     ' + ' · '.join(f'{k} {v[0]}×/{v[1] / 1000:.0f}k' for k, v in sorted(C.items(), key=lambda q: -q[1][0])[:16]))
    return aus


def zeige(name, m, alt=None):
    s = m['start']; q = (alt or {}).get('start')
    v = lambda a, b, f='{:.0f}': f.format(a) + (f' ({f.format(b)})' if b is not None else '')
    A = lambda k: q.get(k) if q else None; K = lambda k: (q['karteGanz'].get(k) if q else None)
    print(f"\n== {name}" + (' (in brackets: before)' if alt else ''))
    wq = (q or {}).get('warten') or {}; print(f"   waits for: {v(s['warten']['mb'], wq.get('mb'), '{:.1f}')} MB in {v(s['warten']['dateien'], wq.get('dateien'))} files: " + ' · '.join(f'{k} {n:.1f}' for k, n in s['warten']['groesste'][:26]))
    print(f"   start: {v(s['mb'], A('mb'), '{:.1f}')} MB in {v(s['dateien'], A('dateien'))} files, later {s['spaeter']['mb']:.1f} MB in {s['spaeter']['dateien']} more · {v(s['sek'], A('sek'), '{:.1f}')} s, of it the page busy {v(s['arbeit'] / 1000, A('arbeit') / 1000 if q else None, '{:.1f}')} s, modules {v(s['moduleSumme'] / 1000, A('moduleSumme') / 1000 if q else None, '{:.1f}')} s")
    print(f"   programs: {v(s['programme'], A('programme'))} for the first picture, {v(s['programmeGanz'], A('programmeGanz'))} in all · on the card: textures {v(s['karteGanz']['texturen'], K('texturen'))} MB in {s['karteGanz']['nTexturen']}, targets {v(s['karteGanz']['ziele'], K('ziele'))} MB, buffers {v(s['karteGanz']['puffer'], K('puffer'))} MB · heap {v(s['heap'], A('heap'))} MB · {s['szene']['netze']} meshes")
    print('   files: ' + ' · '.join(f'{k} {n}×/{mb:.1f}' for k, (n, mb) in list(s['arten'].items())[:14]))
    print('   largest: ' + ' · '.join(f'{k} {n:.1f}' for k, n in s['groesste'][:14]))
    print('   sections (ms, of it busy): ' + ' · '.join(f'{a} {b} ({c})' for a, b, c in s['abschnitte']))
    print('   dearest modules (ms): ' + ' · '.join(f'{a} {b}' for a, b in s['module'][:18]))
    print('   dearest when built (ms): ' + ' · '.join(f'{a} {b}' for a, b in s['bau'][:14]))
    if m.get('orte'):
        print(f"   {'place':12s} {'calls':>12s} {'mio. tri.':>14s} {'standing':>10s} {'ms/picture':>14s} {'95 %':>6s} {'three':>6s}  over 50 ms (moving, arriving)  programs   dearest ticks")
        for k, o in m['orte'].items():
            if not o: print(f'   {k:12s} –'); continue
            p = ((alt or {}).get('orte') or {}).get(k) or {}
            print(f"   {k:12s} {v(o['aufrufe'], p.get('aufrufe')):>12s} {v(o['dreiecke'] / 1e6, p['dreiecke'] / 1e6 if p else None, '{:.2f}'):>14s} {o['stillAufrufe']:>10d} {v(o['ms'], p.get('ms'), '{:.1f}'):>14s} {o['ms95']:6.1f} {o['zeichnen']:6.1f}  {o['lang'][0]}/{o['lang'][1]}  {o['ankunft'][0]}/{o['ankunft'][1]}   {o['programme']}   " + ' '.join(f'{a} {b}' for a, b in o['takte'][:5]))
    for f in m.get('fehler') or []: print('   FAULT', f[:300])


def bilder(b, port, name, orte, ziel):
    """the same places as pictures, drawn by the processor"""
    os.makedirs(ziel, exist_ok=True); errs = []
    ctx, pg, _ = oeffne(b, port, name, errs, leer=False, dpr=1); pg.wait_for_function('window.PAV_LOADED', timeout=600000); pg.wait_for_function("document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=60000); pg.wait_for_timeout(2500)
    pg.evaluate(lies(os.path.join(HIER, 'tempo_orte.js'))); tagstill(pg); zeit = {}
    for k in orte:
        pg.evaluate("window.FREEZE = false"); pg.evaluate(f"TEMPO_ORTE['{k}'].hin()")
        for _ in range(600):
            if pg.evaluate(f"!TEMPO_ORTE['{k}'].bis || TEMPO_ORTE['{k}'].bis()"): break
            pg.wait_for_timeout(500)
        pg.wait_for_timeout(3500 if k.startswith('fertig') else 2000); pg.evaluate("window.FREEZE = true"); pg.wait_for_timeout(200)
        pg.evaluate("window.BILDER && BILDER.jetzt()"); pg.wait_for_timeout(600)
        # how long the processor needs for one picture: it works off the very commands a card would get
        zeit[k] = pg.evaluate("""(() => { const g = GAME.R.getContext(), px = new Uint8Array(4), T = []; for (let i = 0; i < 4; i++) { const a = performance.now(); GAME.shot(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); T.push(performance.now() - a); } return Math.round(Math.min(...T)); })()""")
        d = pg.evaluate("(() => { GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.92); })()")
        open(os.path.join(ziel, f'{name}-{k}.jpg'), 'wb').write(base64.b64decode(d.split(',')[1]))
        if pg.evaluate(f"!!TEMPO_ORTE['{k}'].weg"): pg.evaluate(f"TEMPO_ORTE['{k}'].weg()")
    print(f'   {name}: pictures in {ziel}; the processor needs for one (ms): ' + ' · '.join(f'{k} {v}' for k, v in zeit.items()), flush=True)
    for e in errs[:6]: print('   FAULT', e[:300])
    ctx.close(); return zeit


ALLE = ['vogel', 'plan', 'fuss', 'strasse', 'abend', 'fertig', 'fertigfuss', 'fertigabend']


def main(argv=None):
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('gaerten', nargs='*'); a.add_argument('--gegen'); a.add_argument('--aus', default=os.path.join(ROOT, 'out', 'planer_tempo', 'stand.json')); a.add_argument('--orte'); a.add_argument('--kurz', action='store_true')
    a.add_argument('--wer', action='store_true'); a.add_argument('--programme', action='store_true'); a.add_argument('--bilder'); a.add_argument('--nurbilder', action='store_true'); a.add_argument('--dist', default=os.path.join(ROOT, 'viz3', 'dist'))
    o = a.parse_args(argv); namen = o.gaerten or BEISPIELE; orte = o.orte.split(',') if o.orte else ALLE; dist = os.path.abspath(o.dist)
    alt = json.loads(lies(o.gegen)) if o.gegen else {}; aus = {}; srv, port = server(dist)
    try:
        for name in namen:
            if name not in BEISPIELE: paket(name, port)
        with lib.browser() as b:
            for name in namen:
                if not o.nurbilder:
                    errs = []; t0 = time.time(); print(f'… {name}', flush=True); ctx, pg, netz = oeffne(b, port, name, errs); m = aus[name] = {'start': start(pg, netz, dist, port)}
                    if o.programme:
                        P = pg.evaluate('(' + "() => { " + lies(os.path.join(HIER, 'tempo_orte.js')) + " return [TEMPO_PROGRAMME(), TEMPO_BILDER()]; })()"); m['start']['liste'] = P
                        print('   shader programs (id, kind, used, by whom):'); [print(f'      {x[0]:4d} {x[1]:24s} {x[2]:4d}  {x[3][:220]}') for x in P[0]]
                        print('   largest textures on the card (MB):'); [print(f'      {x[0]:7.2f} {x[1]:>16s}  {x[2][:60]}  {x[3][:160]}') for x in P[1][:60]]; print('   targets:', m['start']['karteGanz']['groessteZiele'])
                    if not o.kurz: m['orte'], f = bilder_zaehlen(pg, orte); errs += f
                    if o.wer:
                        pg.evaluate(lies(os.path.join(HIER, 'tempo_orte.js'))); tagstill(pg)
                        for k in orte:
                            pg.evaluate(f"TEMPO_ORTE['{k}'].hin()")
                            for _ in range(300):
                                if pg.evaluate(f"!TEMPO_ORTE['{k}'].bis || TEMPO_ORTE['{k}'].bis()"): break
                                pg.wait_for_timeout(200)
                            pg.wait_for_timeout(2500 if k.startswith('fertig') else 1500); print(f'\n-- {name}, {k}'); m.setdefault('wer', {})[k] = wer(pg, k)
                            if pg.evaluate(f"!!TEMPO_ORTE['{k}'].weg"): pg.evaluate(f"TEMPO_ORTE['{k}'].weg()")
                    m['fehler'] = [e for e in errs if '404' not in e]; ctx.close(); zeige(name, m, alt.get(name)); print(f'   ({time.time() - t0:.0f} s)', flush=True)
                if o.bilder: aus.setdefault(name, {})['software'] = bilder(b, port, name, orte, os.path.abspath(o.bilder))
    finally: srv.terminate()
    if not o.nurbilder:
        os.makedirs(os.path.dirname(os.path.abspath(o.aus)), exist_ok=True)
        with open(o.aus, 'w', encoding='utf8') as g: json.dump(aus, g, ensure_ascii=False, indent=1)
        print('→', os.path.relpath(o.aus, ROOT))
    return aus


if __name__ == '__main__': main()
