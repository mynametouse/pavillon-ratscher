# the true roofs of the houses round a garden weigh some megabytes and are asked for anew whenever it opens (daten/frisch.js). The third step has them fetched already, behind everything
# else, so that the browser has them when the garden opens (planer/weiter.js): the very same files, once for a place, not for somebody who saves data, given up when one goes back
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_karte_dachform
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
port = sys.argv[1]; ck = lib.Checks('planer_karte_dachform'); errs = []; LAT, LON = 51.0375, 13.7628
M.HAUS[:] = [(LAT, LON, [(-6, -5), (6, -5), (6, 5), (-6, 5)]), (LAT, LON, [(40, -5), (52, -5), (52, 5), (40, 5)])]
def schritt3(b, aus=(), vorher=''):
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True); vorher and ctx.add_init_script(vorher); G = M.route(ctx, aus); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300]))
    pg.goto(f'http://localhost:{port}/planer/neu.html#ort={LAT},{LON},18.8'); pg.wait_for_function('window.PLANER && PLANER.karte.fertig()', timeout=20000)
    pg.evaluate("o => PLANER.grenze.setze({ P: [[-15, -20], [15, -20], [15, 20], [-15, 20]], zu: true, S: [], hand: true, o })", {'lat': LAT, 'lon': LON}); weiter(pg); return ctx, pg, G
def weiter(pg):
    pg.get_by_role('button', name='Das ist mein Grundstück').click(); pg.wait_for_function('PLANER.S.schritt === 3 && PLANER.teil && PLANER.teil.funde && !PLANER.teil.funde.zustand().sucht', timeout=60000)
haeuser = lambda G: [u for a, u in G if a == 'haeuser']
def bis(pg, G, n, ms=15000):
    while len(haeuser(G)) < n and ms > 0: pg.wait_for_timeout(100); ms -= 100
    pg.wait_for_timeout(600); return haeuser(G)

with lib.browser() as b:
    ctx, pg, G = schritt3(b); L = bis(pg, G, 3); erst = next((i for i, (a, _) in enumerate(G) if a == 'haeuser'), 0)
    ck('there are houses of the open map', pg.evaluate("PLANER.teil.paket().bestand.filter(d => d.typ === 'haus' && d.quelle === 'basemap').length") == 1 and pg.evaluate('PLANER.teil.paket().umgebung.haeuser.length') == 1)
    ck('their true roofs are fetched in the third step', [u.rsplit('/', 1)[-1] for u in L] == ['lod2_3857_null.json', '1.json', '7.b3dm'], L)
    ck('… when the map and the photo stand', erst > 0 and not [u for a, u in G[erst:] if a in ('luftbild', 'karte', 'namen', 'regen', 'hoehen')], [a for a, _ in G])
    ck('nothing of it is kept, the houses have the usual roof there', 'lod2' not in pg.evaluate('JSON.stringify([PLANER.teil.paket(), { ...localStorage }])'))
    pg.locator('#schritte button').nth(1).click(); pg.wait_for_function('PLANER.S.schritt === 2'); weiter(pg); pg.wait_for_timeout(2500); ck('a step back and forward: they are not fetched again', L and haeuser(G) == L, haeuser(G))
    # the garden opens: the same files again, now for good. (The program itself is not needed here)
    pg.route('**/planer-*.js', lambda r: r.abort()); pg.get_by_role('button', name='Passt so, in 3D öffnen').click(); pg.wait_for_url('**/garten.html?g=*', timeout=30000); pg.wait_for_function('window.GRUNDSTUECK', timeout=30000)
    ck('the garden asks for the very same files', L and haeuser(G)[3:] == L, haeuser(G)); G.los(); ctx.close()

    ctx, pg, G = schritt3(b, aus=('haeuser-haengt',)); weg = []; pg.on('requestfailed', lambda r: weg.append((r.url.rsplit('/', 1)[-1], r.failure))); bis(pg, G, 3); pg.locator('#schritte button').nth(1).click(); pg.wait_for_function('PLANER.S.schritt === 2'); pg.wait_for_timeout(500)
    ck('who goes back before they have come gives them up', len(haeuser(G)) == 3 and any(u == '7.b3dm' and 'ABORTED' in str(f) for u, f in weg), [haeuser(G), weg])
    weiter(pg); ck('… and has them fetched the next time', len(bis(pg, G, 6)) == 6, haeuser(G)); G.los(); ctx.close()

    ctx, pg, G = schritt3(b, vorher="Object.defineProperty(Navigator.prototype, 'connection', { get: () => ({ saveData: true }) })"); pg.wait_for_timeout(2500); ck('nothing is fetched ahead for somebody who saves data', not haeuser(G), haeuser(G)); G.los(); ctx.close()
ck.errors(errs); ck.done()
