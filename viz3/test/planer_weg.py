# the general garden planner from its first page into the garden in 3D: an example, planned in, left and opened again; then a property of one's own from the (made-up) map
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_weg        one half only: planer_weg:beispiel, planer_weg:eigen
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
port = sys.argv[1]; nur = sys.argv[2:] or ['beispiel', 'eigen']
OUT = lib.out('planer_weg'); ck = lib.Checks('planer_weg'); errs = []
def bild(pg, name): pg.screenshot(path=os.path.join(OUT, name + '.png'))
def drin(pg):
    pg.wait_for_url('**/garten.html?g=*', timeout=30000); pg.wait_for_function('window.PAV_LOADED', timeout=120000)
def rahmen(pg): pg.goto(pg.url + '&gg'); pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=120000); pg.wait_for_timeout(1200)
def seite(b, aus=()):
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True); M.route(ctx, aus); pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); return ctx, pg
fremd = "Object.keys(localStorage).filter(k => !k.startsWith('gp-')).length"

with lib.browser() as b:
    if 'beispiel' in nur:
        ctx, pg = seite(b); pg.goto(f'http://localhost:{port}/planer/'); pg.wait_for_selector('.gp-beispiel .gp-auf', timeout=20000); pg.wait_for_timeout(400); bild(pg, '1-anfang')
        ck('the first page offers a new property and three examples', pg.locator('.gp-beispiel').count() == 3 and pg.locator('.gp-neu').count() == 1)
        ck('nothing to roll sideways', pg.evaluate('document.documentElement.scrollWidth <= innerWidth'))
        pg.locator('.gp-beispiel[data-b=hang] .gp-auf').click(); drin(pg); id = pg.evaluate('GRUNDSTUECK.id'); rahmen(pg)
        ck('the example opens in 3D under a name of its own', pg.evaluate('PAV_RAUM') == 'gp-' + id and pg.evaluate('SITE.haeuser.length') > 1, id)
        # something planned: a bench beside where one stands
        n = pg.evaluate("(() => { const [x, y] = SITE.start.pos; GBAU.add('gartenbank', x, y, 0); return GBAU.state.items.length; })()"); ck('a bench is planned', n == 1, n)
        pg.wait_for_function('window.PLANER_GESICHERT', timeout=30000); bild(pg, '2-geplant')
        pg.goto(f'http://localhost:{port}/planer/'); pg.wait_for_selector(f'.gp-blatt[data-id="{id}"]', timeout=20000); pg.wait_for_timeout(500); bild(pg, '3-regal')
        ck('the garden lies on the shelf now', pg.locator('.gp-blatt').count() == 1)
        # the room is emptied: what comes back can only come from the shelf
        pg.evaluate("id => Object.keys(localStorage).filter(k => k.startsWith('gp-' + id) || k === 'gp-raum:' + id).forEach(k => localStorage.removeItem(k))", id)
        pg.locator(f'.gp-blatt[data-id="{id}"] .gp-auf').click(); drin(pg); rahmen(pg)
        ck('opened again it is as it was left', pg.evaluate("GBAU.state.items.map(i => i.typ).join()") == 'gartenbank', pg.evaluate('JSON.stringify(GBAU.state.items)')[:300])
        ck('nothing of the other garden in the store', pg.evaluate(fremd) == 0 and pg.evaluate('GP_WACHE.verstoesse.length') == 0); ctx.close()
    if 'eigen' in nur:
        # (out: 'namen', the official map with the names of the streets – and the houses)
        ctx, pg = seite(b, ('namen',)); pg.goto(f'http://localhost:{port}/planer/'); pg.wait_for_selector('.gp-neu', timeout=20000); pg.locator('.gp-neu').click(); pg.wait_for_url('**/neu.html', timeout=20000)
        pg.goto(f'http://localhost:{port}/planer/neu.html#ort=50.9836,11.0276,18.8'); pg.reload(); pg.wait_for_function('window.PLANER && PLANER.karte.fertig() && !PLANER.sammler.laedt()', timeout=20000); pg.wait_for_timeout(500)
        pg.mouse.click(820, 330); pg.wait_for_function('PLANER.grenze.stand().zu', timeout=10000)
        pg.get_by_role('button', name='Das ist mein Grundstück').click(); pg.wait_for_function('PLANER.S.schritt === 3'); soll = pg.evaluate('JSON.stringify(PLANER.S.paket.grenze)')
        # step 3: no service knows this village (all of them are out here), so it says so and lets one set things; a tree by hand, then on
        pg.wait_for_function('PLANER.teil && PLANER.teil.funde && !PLANER.teil.funde.zustand().sucht', timeout=60000); pg.wait_for_timeout(500); bild(pg, '4-gefunden')
        t = pg.inner_text('#tafel'); ck('step 3 comes although nothing answers, and says what is missing', 'Das habe ich gefunden' in t and 'Gelände' in t and 'Häuser' in t, t[:400])
        pg.get_by_role('button', name='Baum', exact=True).click(); pg.mouse.click(780, 300); pg.wait_for_timeout(200)
        n = pg.evaluate("PLANER.teil.paket().bestand.filter(d => d.typ === 'baum').length"); ck('a tree set by hand', n == 1, n)
        pg.get_by_role('button', name='Passt so, in 3D öffnen').click(); drin(pg); rahmen(pg); bild(pg, '5-eigen-3d')
        ck('one\'s own border in 3D', pg.evaluate('JSON.stringify(SITE.garden)') == soll and len(json.loads(soll)) == 4, soll)
        ck('… and the tree in it', pg.evaluate("(GRUNDSTUECK.bestand || []).filter(d => d.typ === 'baum').length") == 1)
        ck('nothing of the other garden in the store', pg.evaluate(fremd) == 0 and pg.evaluate('GP_WACHE.verstoesse.length') == 0); ctx.close()
    ck.errors(errs); ck.done()
