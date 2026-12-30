# natur-start (V65): the later visits. What the first one worked out is taken from the browser's store (boot/laden_vorrat.js), and „Garten planen“ opens together with the page (modus/modus.js).
#   bash tools/browser_lock.sh python3 viz3/test/run.py --port 9421 --serve natur_start        (parts: erster, ohne, zweiter, zurueck, wahl)
# erster   the first visit puts away what it worked out; the planner stands there in its own light and view in the moment the loading picture goes, nothing flies or dissolves afterwards
# ohne     a second start in the same browser (its profile stays in out/natur_start/profil) that works everything out again (?ohnevorrat): what differs now is painted by chance (Math.random:
#          the old garage's wall and others) and says nothing about the store
# zweiter  … and one that takes everything from the store – the same garden: painted pictures, four views, the sequence of random numbers
# zurueck  leaving the planner: the hour, the weather and the view of the game are as they were
# wahl     chosen on the start page while the page loads: garden, then changed to the open world – no light of the planner is left; ?spaeterplaner: the way it was before
# messen   (only when asked for) seconds: the version in viz3/extra/natur-v65-start/basis.txt and this one, both as published, in turns on the same machine: later visits, the first visit after
#          a new version, the first visit at 50 Mbit/s, later visits on a phone. The numbers stand in the log; what is checked is that both open and that nothing got slower
# Seconds are measured by tools/start/vergleich.py. Each mode from its tile: viz3/test/modus.py. Net for net without a browser: viz3/test/nachbau/start.mjs.
import sys, os, json, shutil, base64, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import lib
from playwright.sync_api import sync_playwright
port = sys.argv[1]; TEILE = [t for t in lib.parts(['erster', 'ohne', 'zweiter', 'zurueck', 'wahl', 'messen']) if t != 'messen' or 'messen' in ','.join(sys.argv[2:])]; OUT = lib.out('natur_start'); ck = lib.Checks('natur_start')
WEB = '?gg&lage=echt&bauphase=0'
# what stands there right after the task in which the page opened
VOR = """{ let da; Object.defineProperty(window, 'PAV_LOADED', { configurable: true, get: () => da, set(v) { if (v && !da) setTimeout(() => { const P = GAME.P, D = document.body.dataset;
  window.__auf = { gg: D.gg, flug: D.ggFlug || '', ankommen: D.ankommen || '', blende: BLENDE.an, licht: !!GGTAGLICHT.S.vor, uhr: CLOCK.t % 1440, mode: P.mode, az: P.az, el: P.el, r: P.r, tgt: P.tgt.slice(), bild: !!document.querySelector('#ladebild.fertig') }; }, 0); da = v; } }); }"""
ORTE = [('eingang', 4.2, 30.5, 0.2, 190, -4), ('garage', 6.5, 9.5, 0.1, 215, -5), ('wiese', -6.0, -12.0, 0.1, 40, -4), ('oben', None, 0, 0, 0, 0)]
# every canvas and row of pixels a thing of the scene wears: its size and the mean colour of 8 x 8 fields. (Not a sum over the dots: whether the browser paints a canvas on the processor or
# on the card changes from start to start, and with it the soft edge of an ellipse – the wash house's painted front, 30.12.2026)
GEMALT = """(() => { const S = new Map(), N = 8, sum = (d, w, h) => { const z = new Float64Array(N * N * 4), n = new Float64Array(N * N); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = Math.floor(y * N / h) * N + Math.floor(x * N / w), i = (y * w + x) * 4; n[k]++; for (let c = 0; c < 4; c++) z[k * 4 + c] += c < 3 ? d[i + c] * d[i + 3] / 255 : d[i + 3]; }
    return [[w + 'x' + h], [...z].map((v, i) => +(v / n[i >> 2]).toFixed(1))]; };
  GAME.scene.traverse(o => { for (const m of [].concat(o.material || [])) for (const k of ['map', 'normalMap', 'roughnessMap', 'alphaMap']) { const t = m && m[k], i = t && t.image; if (!i || S.has(i)) continue;
    try { if (i.getContext && i.width * i.height <= 4e6) S.set(i, sum(i.getContext('2d').getImageData(0, 0, i.width, i.height).data, i.width, i.height)); else if (i.data && i.data.length === i.width * i.height * 4 && i.data.length < 5e6) { const q = sum(i.data, i.width, i.height); q[0].push('data'); S.set(i, q); } } catch (e) {} } });
  return JSON.stringify([...S.values()]); })()"""


def seite(ctx, frage, errs):
    pg = ctx.new_page(); lib.preset(pg, 'schnell'); pg.add_init_script(VOR)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' else None)
    pg.goto(f'http://localhost:{port}/index.html{WEB}{frage}', timeout=300000, wait_until='domcontentloaded'); return pg


def offen(pg):
    pg.wait_for_function('window.__auf', timeout=900000, polling=500); return pg.evaluate('window.__auf')


def abweichung(pg, a, b):
    return pg.evaluate("""async ([a, b]) => { const g = async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = 320; c.height = 158; const x = c.getContext('2d'); x.drawImage(i, 0, 0, 320, 158); return x.getImageData(0, 0, 320, 158).data; };
      const x = await g(a), y = await g(b); let s = 0; for (let i = 0; i < x.length; i++) s += Math.abs(x[i] - y[i]); return s / x.length / 0.75; }""", [a, b])


def browser(pw, profil='', leer=False):
    d = os.path.join(OUT, 'profil' + profil)
    if leer: shutil.rmtree(d, ignore_errors=True)
    return pw.chromium.launch_persistent_context(d, args=lib.ARGS, viewport={'width': 1280, 'height': 631})


def messen():
    import subprocess
    sha = open(os.path.join(lib.ROOT, 'viz3', 'extra', 'natur-v65-start', 'basis.txt')).read().split()[0]; W = '/tmp/start_basis'; los = lambda *k: subprocess.run(k, cwd=lib.ROOT, check=True)
    if not os.path.isdir(W): lib.stand(sha); los('git', 'worktree', 'add', '-q', '--detach', W, sha); os.symlink(os.path.realpath(os.path.join(lib.ROOT, 'viz3', 'node_modules')), os.path.join(W, 'viz3', 'node_modules'))
    os.environ['MIN'] = '1'; los('bash', 'tools/start/klar.sh', 'vorher', W); los('bash', 'tools/start/klar.sh', 'nachher')
    for name, o in (('later visits', ['--runden', '3']), ('the first visit after a new version', ['--fassung', '--runden', '3']), ('the first visit, 50 Mbit/s', ['--erster', '--netz', '50,25', '--runden', '2']), ('later visits on a phone', ['--handy', '--frage', '', '--runden', '2'])):
        aus = os.path.join(OUT, 'messen.json'); print(f'\n== {name}', flush=True)
        los(sys.executable, 'tools/start/vergleich.py', 'out/start/vorher', 'out/start/nachher', '--aus', aus, *o); R = json.load(open(aus)); v, n = (min(w['main thread, processor'] for w in R[k]) for k in ('vorher', 'nachher'))
        ck(f'{name}: the page has not become dearer', n < v * 1.03, f'{v:.1f} s of the processor before, {n:.1f} s now')
    for d in ('vorher', 'nachher'): shutil.rmtree(os.path.join(lib.ROOT, 'out', 'start', d), ignore_errors=True)  # (they point at all of the assets: a gigabyte among the pictures GitHub keeps)


if 'messen' in TEILE: messen()
with sync_playwright() as pw:
    errs = []; MERK = os.path.join(OUT, 'erster.json')
    for name, frage in (('erster', '&modus=garten'), ('ohne', '&modus=garten&ohnevorrat'), ('zweiter', '&modus=garten')):
        if name in TEILE:
            ctx = browser(pw, leer=name == 'erster')
            pg = seite(ctx, frage, errs); a = offen(pg); r = {'auf': a, 'h': pg.evaluate('PAV_BUILD.h')}
            r['zeit'] = pg.evaluate("LADEZEIT.werte().gesamt"); r['S'] = pg.evaluate("({ ...LADEVORRAT.S, wer: Object.keys(LADEVORRAT.S.wer).length, voraus: LADEBILDER.S.geholt })")
            print(name, round(r['zeit'] / 1000, 1), 's', r['S'], flush=True)
            print('   dearest to work out:', pg.evaluate("Object.entries(LADEVORRAT.S.wer).map(([k, v]) => [k.slice(0, 24), Math.round(v[1])]).sort((a, b) => b[1] - a[1]).slice(0, 6).map(x => x.join(' ')).join(' | ')"), flush=True)
            ck(f'{name}: „Garten planen“ is open in the moment the loading picture goes', a['gg'] == '1' and a['bild'] and a['mode'] == 'orbit', str(a))
            ck(f'{name}: in its own light, and nothing flies or dissolves', a['licht'] and not a['flug'] and not a['ankommen'] and not a['blende'], str(a))
            if name == 'erster': ck('the first visit puts away what it worked out', pg.evaluate("LADEVORRAT.sichere().then(() => LADEVORRAT.S.neu > 15 && !LADEVORRAT.S.fehler && LADEVORRAT.S.mb > 5)"), str(pg.evaluate('LADEVORRAT.S.mb')))
            pg.wait_for_function("!window.BWSTRAUCH || !BWSTRAUCH.S || !BWSTRAUCH.S.queue || !BWSTRAUCH.S.queue.length", timeout=120000, polling=500)
            # (the wild flowers at the brook come with files of their own, by and by: on a slow machine they were still on their way when the clock was stopped, 30.12.2026, 22:50. Until as many
            # pictures are painted as at the first visit; there until no more come)
            soll = len(json.load(open(MERK))['gemalt']) if name != 'erster' and os.path.exists(MERK) else 0; n0, t0 = -1, time.time()
            while time.time() - t0 < 150:
                pg.wait_for_timeout(4000); n1 = len(json.loads(pg.evaluate(GEMALT)))
                if n1 >= soll and n1 == n0: break
                n0 = n1
            print(f'   {n1} painted pictures after {time.time() - t0:.0f} s', flush=True)
            pg.wait_for_timeout(1500); pg.evaluate("window.FREEZE = true; 0")
            if name == 'zweiter': lib.page_shot(pg, OUT, 'zweiter_besuch', 25000)
            pg.evaluate("MODUS.close(); 0"); r['gemalt'] = json.loads(pg.evaluate(GEMALT)); r['zufall'] = pg.evaluate('LADEVORRAT.zufall()'); pg.evaluate("GBAU.exit(); 0")
            for n, x, y, z, yaw, pitch in ORTE:
                pg.evaluate("GAME.go('modell'); 0" if x is None else f"GAME.view({x}, {y}, {z} + 1.62, {yaw}, {pitch}, 60); 0")
                u = pg.evaluate("(() => { GAME.shot(); return document.querySelector('#stage canvas').toDataURL('image/jpeg', 0.9); })()")
                open(os.path.join(OUT, f'{n}_{name}.jpg'), 'wb').write(base64.b64decode(u.split(',')[1]))
            if name == 'erster': json.dump(r, open(MERK, 'w'))
            elif os.path.exists(MERK) and (E := json.load(open(MERK)))['h'] == r['h']:
                nah = lambda q: min((max(abs(x - y) for x, y in zip(q[1], p[1])) for p in r['gemalt'] if p[0] == q[0]), default=255)
                weit = sorted(((round(nah(q), 1), ' '.join(q[0])) for q in E['gemalt']), reverse=True); neu = [w for w in weit if w[0] >= 3 and w[1] not in E.get('zufall_bilder', [])]
                if name == 'ohne': E['zufall_bilder'] = [w[1] for w in weit if w[0] >= 3]; json.dump(E, open(MERK, 'w')); ck('ohne: only a few pictures are painted by chance', len(neu) <= 4, str(weit[:6]))
                else: ck('zweiter: every painted picture as at the first visit', len(E['gemalt']) > 40 and not neu, f"{len(weit)} pictures, the largest differences of a field in steps of 255: {weit[:5]}, by chance: {E.get('zufall_bilder')}")
                ck(f'{name}: the random numbers stand where they stood', r['zufall'] == E['zufall'])
                for n, *_ in ORTE:
                    d = abweichung(pg, *['data:image/jpeg;base64,' + base64.b64encode(open(os.path.join(OUT, f'{n}_{q}.jpg'), 'rb').read()).decode() for q in ('erster', name)]); ck(f'{name}: the same view, {n}', d < 4, f'mean difference {d:.2f} of 255')
                ck(f'{name}: the planner looks from the same place', all(abs(a[k] - E['auf'][k]) < 0.01 for k in ('az', 'el', 'r')), str([E['auf']['r'], a['r']]))
                if name == 'zweiter': ck('it takes everything from there, works nothing out again and holds none of it twice', r['S']['n'] >= E['S']['neu'] - 2 and r['S']['neu'] <= 2 and r['S']['haelt'] == 0, str(r['S']))
                else: ck('?ohnevorrat: nothing is taken', r['S']['n'] == 0 and not r['S']['an'])
            else: ck(f'{name}: there is a first visit of the same build to compare with', False)
            ctx.close()
    if 'zurueck' in TEILE:
        ctx = browser(pw, '_zurueck', True); W = {}
        for name, frage in (('jetzt', '&modus=garten'), ('frueher', '&modus=garten&spaeterplaner')):
            pg = seite(ctx, frage, errs); a = offen(pg); pg.wait_for_function("window.GG && GG.on && !document.body.dataset.ggFlug", timeout=120000, polling=300); pg.wait_for_timeout(2500)
            w = W[name] = {'auf': a, 'da': pg.evaluate("({ r: GAME.P.r, az: GAME.P.az, el: GAME.P.el, uhr: Math.round(CLOCK.t % 1440), w: WETTER.S.preset })")}
            pg.evaluate("window.FREEZE = true; GBAU.exit(); GAME.go('modell'); 0"); w['weg'] = pg.evaluate("({ az: +GAME.P.az.toFixed(1), el: GAME.P.el, tgt: GAME.P.tgt.map(v => +v.toFixed(2)), w: WETTER.S.preset, vor: GGTAGLICHT.S.vor })"); pg.close()
        ck('?spaeterplaner: opens after the page, as before', W['frueher']['auf']['gg'] != '1')
        ck('the same view, hour and weather as the way before', all(abs(W['jetzt']['da'][k] - W['frueher']['da'][k]) < 0.5 for k in ('r', 'az', 'el')) and abs(W['jetzt']['da']['uhr'] - W['frueher']['da']['uhr']) <= 2 and W['jetzt']['da']['w'] == W['frueher']['da']['w'], str([w['da'] for w in W.values()]))
        ck('leaving it: the game looks where it looked, its weather is back', W['jetzt']['weg'] == W['frueher']['weg'] and W['jetzt']['weg']['vor'] is None, str([w['weg'] for w in W.values()])); ctx.close()
    if 'wahl' in TEILE:
        # (a real start: the page asks what one wants to do while it loads)
        ctx = browser(pw, '_wahl', True); pg = seite(ctx, '&modus=wahl', errs)
        pg.wait_for_function("!!document.querySelector('#modus .md-tile')", timeout=300000); pg.click('#modus .md-tile[data-m=garten] .md-go', no_wait_after=True)
        pg.wait_for_function("window.GGTAGLICHT && GGTAGLICHT.S.vor", timeout=600000, polling=100); frueh = pg.evaluate('!window.PAV_LOADED')
        pg.click('#modus .md-tile[data-m=welt] .md-go', no_wait_after=True); a = offen(pg)
        pg.wait_for_function("MODUS.cur === 'welt'", timeout=60000, polling=200); pg.wait_for_timeout(800)
        s = pg.evaluate("({ licht: !!GGTAGLICHT.S.vor, gg: !!(window.GG && GG.on), offen: !document.getElementById('modus').hidden, w: WETTER.S.preset || '' })")
        ck('garden chosen while the page loads: its light comes before the graphics are prepared', frueh)
        ck('… and somebody who then takes the open world finds the light of the game', not s['licht'] and not s['gg'] and not s['offen'], str(s)); lib.page_shot(pg, OUT, 'offene_welt'); ctx.close()
    for d in ('profil_zurueck', 'profil_wahl') + (('profil',) if 'ohne' in TEILE else ()): shutil.rmtree(os.path.join(OUT, d), ignore_errors=True)
    ck.errors([e for e in errs if 'Failed to load resource' not in e and 'Datei fehlt' not in e])
ck.done()
