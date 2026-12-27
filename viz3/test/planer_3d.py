# the 3D garden of any property (viz3/planer/bauen3d.py, naht.py): each invented garden starts without an error, shows its own border, ground and things, and
# nothing of the other garden – neither in its store nor on the screen.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_3d        one garden only: planer_3d:hang
import sys, os, json, re, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
nur = sys.argv[2:] or ['eben', 'hang', 'l-form']
OUT = lib.out('planer_3d'); ck = lib.Checks('planer_3d'); errs = []; fehlt = []; menge = {}
with lib.browser() as b:
    for name in nur:
        ctx = b.new_context(viewport={'width': 1280, 'height': 631}); pg = ctx.new_page(); errs.clear(); fehlt.clear(); menge.clear()
        pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text[:300]) if m.type == 'error' else None)
        pg.on('response', lambda r: fehlt.append(f'{r.status} {r.url}') if r.status >= 400 and 'favicon' not in r.url else None)
        def zaehle(r):
            try: menge[r.url] = r.sizes()['responseBodySize']
            except Exception: pass
        pg.on('requestfinished', zaehle)
        pg.goto(f'http://localhost:{port}/planer/leer.txt'); pg.evaluate("localStorage.setItem('pav-probe', 'Ratscher')"); fehlt.clear(); errs.clear()
        paket = json.loads(pg.request.get(f'http://localhost:{port}/planer/beispiele/{name}.json').text())
        t0 = time.time()
        pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel={name}&gg', wait_until='load')
        pg.wait_for_function('window.PAV_LOADED', timeout=120000); dauer = time.time() - t0
        pg.wait_for_function("document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=30000); pg.wait_for_timeout(1500)
        print(name, 'loaded in', round(dauer, 1), 's,', round(sum(menge.values()) / 1e6, 1), 'MB in', len(menge), 'requests')
        ck(f'{name}: nothing is missing', not fehlt, json.dumps(fehlt[:6]))
        ck(f'{name}: the border of the packet is the border of the garden', pg.evaluate('JSON.stringify(SITE.garden)') == json.dumps(paket['grenze'], separators=(',', ':')) or pg.evaluate('JSON.stringify(SITE.garden)') == pg.evaluate('g => JSON.stringify(g)', paket['grenze']))
        pg.screenshot(path=os.path.join(OUT, name + '-plan.png'))
        pg.evaluate("GBAU.view('3d')"); pg.wait_for_timeout(1200); pg.screenshot(path=os.path.join(OUT, name + '-3d.png'))
        pg.evaluate("GAME.go('garten')"); pg.wait_for_timeout(1200); pg.screenshot(path=os.path.join(OUT, name + '-fuss.png'))
        fuss = pg.evaluate("(P => ({ x: P.x, y: P.y, z: P.feet, soll: KERN.ground(P.x, P.y) }))(GAME.P)")
        ck(f'{name}: on foot one stands on the ground of the packet', abs(fuss['z'] - fuss['soll']) < 0.05, json.dumps(fuss))
        # what is written on the plan: this garden's own houses, nobody's name from elsewhere
        pg.evaluate("GBAU.view('plan')"); pg.wait_for_timeout(700); schild = pg.evaluate("[...document.querySelectorAll('#topsvg text')].map(e => e.textContent)"); pg.evaluate("GBAU.view('3d')")
        ck(f'{name}: the plan names the houses of this garden only', any(s in ('Haus', 'Schuppen', 'Garage') for s in schild) and not set(schild) & {'Hubert', 'Ronald', 'Pavillon', 'Platte'} and ('Garage' in schild) == ('garage' in json.dumps(paket['bestand'])), json.dumps(schild, ensure_ascii=False)[:300])
        # the houses: one group of its own for each, those round about together; nobody walks through a wall
        soll = sorted(d['id'] for d in paket['bestand'] if d['typ'] in ('haus', 'mauer'))
        ck(f'{name}: every house and every wall of the packet stands there', pg.evaluate("window.HAEUSER ? [...HAEUSER.dinge.keys()].sort() : []") == soll, json.dumps(soll))
        ck(f'{name}: the houses round about stand there', pg.evaluate("!!(window.HAEUSER && HAEUSER.umgebung && HAEUSER.umgebung.children.length)"))
        durch = pg.evaluate("""() => GRUNDSTUECK.bestand.filter(d => d.typ === 'haus').concat(GRUNDSTUECK.umgebung.haeuser.slice(0, 2).map((d, i) => ({ ...d, id: 'n' + i }))).map(d => {
          const F = d.grundriss, S = F.map((a, i) => [a, F[(i + 1) % F.length]]).sort((p, q) => Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) - Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]))[0],
            m = [(S[0][0] + S[1][0]) / 2, (S[0][1] + S[1][1]) / 2], c = F.reduce((s, q) => [s[0] + q[0] / F.length, s[1] + q[1] / F.length], [0, 0]),
            l = Math.hypot(c[0] - m[0], c[1] - m[1]), n = [(c[0] - m[0]) / l, (c[1] - m[1]) / l], P = GAME.P;
          P.x = m[0] - n[0] * 1.2; P.y = m[1] - n[1] * 1.2; P.feet = KERN.ground(P.x, P.y); P.yaw = Math.atan2(n[0], n[1]) * 180 / Math.PI;
          GAME.sim(1, 0, 0, 3);
          return { id: d.id, tief: +((P.x - m[0]) * n[0] + (P.y - m[1]) * n[1]).toFixed(2) };
        })""")
        ck(f'{name}: nobody walks through a wall', all(q['tief'] < 0 for q in durch), json.dumps(durch))
        # „Genießen“: in at the gate, into this garden, with the sound on
        pg.locator('[data-bereich=geniessen]').first.dispatch_event('click'); pg.wait_for_timeout(2500)
        wo = pg.evaluate("[GAME.P.x, GAME.P.y, document.body.dataset.ggg || document.body.dataset.gggenuss || '']"); A = pg.evaluate('SITE.ankunft && SITE.ankunft.tor') or [1e6, 1e6]
        ck(f'{name}: „Genießen“ begins behind the gate', ((wo[0] - A[0]) ** 2 + (wo[1] - A[1]) ** 2) ** 0.5 < 14, json.dumps([wo, A]))
        pg.screenshot(path=os.path.join(OUT, name + '-genuss.png'))
        if name == 'hang':
            m = pg.evaluate('perfTest()'); print(m); ck('the performance test measures this garden: its views, how long and how much was loaded', all(w in m for w in ('Vogelblick', 'Zu Fuß', 'Plan ', 'Geladen in', 'MB')) and 'Ratscher' not in m, m[:300])
        ck(f'{name}: the guard had nothing to stop', pg.evaluate('GP_WACHE.verstoesse.length') == 0, pg.evaluate('JSON.stringify(GP_WACHE.verstoesse)')[:300])
        lager = pg.evaluate("JSON.stringify(Object.entries(localStorage).filter(([k]) => !k.startsWith('gp-')))")
        ck(f'{name}: only the planner\'s own names in the store', lager == '[["pav-probe","Ratscher"]]', lager[:300])
        ck.errors(errs, ['404']); ctx.close()
ck.done()
