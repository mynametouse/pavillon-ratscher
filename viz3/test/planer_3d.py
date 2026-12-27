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
        ck(f'{name}: the guard had nothing to stop', pg.evaluate('GP_WACHE.verstoesse.length') == 0, pg.evaluate('JSON.stringify(GP_WACHE.verstoesse)')[:300])
        lager = pg.evaluate("JSON.stringify(Object.entries(localStorage).filter(([k]) => !k.startsWith('gp-')))")
        ck(f'{name}: only the planner\'s own names in the store', lager == '[["pav-probe","Ratscher"]]', lager[:300])
        ck.errors(errs, ['404']); ctx.close()
ck.done()
