# the general garden planner from its first page into the garden in 3D: an example, planned in, left and opened again; then a property of one's own from the (made-up) map
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_weg        one part only: planer_weg:beispiel, planer_weg:eigen, planer_weg:spaet
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
from planer_bild import bild as foto
port = sys.argv[1]; nur = sys.argv[2:] or ['beispiel', 'eigen', 'spaet']
OUT = lib.out('planer_weg'); ck = lib.Checks('planer_weg'); errs = []
def bild(pg, name): foto(pg, OUT, name)
def drin(pg):
    pg.wait_for_url('**/garten.html?g=*', timeout=30000)
    for i in range(7):
        try: pg.wait_for_function('window.PAV_LOADED', timeout=20000); print('FAIL (da) nach', i, pg.evaluate(WIE)); return
        except Exception as e:
            try: w = pg.evaluate(WIE)
            except Exception as f: w = 'keine Antwort: ' + str(f)[:160]
            print('FAIL', i, str(e)[:60].replace('\n', ' '), w, flush=True)
    raise SystemExit(1)
WIE = '''() => { const L = window.LOADLOG, E = performance.getEntriesByType('resource'); return JSON.stringify({ t: Math.round(performance.now() / 100) / 10, schritte: L && L.steps.slice(-5), fehler: L && L.errs.slice(-3), n: E.length, letzte: E.slice(-2).map(e => e.name.slice(-40) + ' ' + Math.round(e.responseEnd)), leicht: window.LEICHT && [LEICHT.an, LEICHT.klein], gl: window.GLINFO && [GLINFO.soft, GLINFO.renderer], wartet: window.HOCH && HOCH.S.wartet, offen: window.BILDER && BILDER.offen() }); }'''
def rahmen(pg): pg.goto(pg.url + '&gg&novoegel'); pg.wait_for_function("window.PAV_LOADED && document.body.dataset.gg === '1' && window.GBAU && GBAU.on", timeout=120000); pg.wait_for_timeout(1200)
def seite(b, aus=()):
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True); M.route(ctx, aus); pg = ctx.new_page()
    if 'ohne' in TEIL: ctx.route('**/vorrat.json', lambda r: r.fulfill(status=404, body=''))
    if 'alt' in TEIL: ctx.route('**/leicht/**', lambda r: r.fulfill(status=404, body='')); ctx.route('**/leicht*.js', lambda r: r.continue_())
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); return ctx, pg
fremd = "Object.keys(localStorage).filter(k => !k.startsWith('gp-')).length"

with lib.browser() as b:
    if 'beispiel' in nur:
        ctx, pg = seite(b); pg.goto(f'http://localhost:{port}/planer/'); pg.wait_for_selector('.gp-beispiel .gp-auf', timeout=20000); pg.wait_for_timeout(400); bild(pg, '1-anfang')
        ck('the first page offers a new property and four examples', pg.locator('.gp-beispiel').count() == 4 and pg.locator('.gp-neu').count() == 1)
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
        # meanwhile the garden's files come (planer/vorholen.js): all are there that are named, and they are nine tenths of what the first picture waits for
        pg.wait_for_function('PLANER.VORHOLEN.stand.los && PLANER.VORHOLEN.stand.da === PLANER.VORHOLEN.stand.alle', timeout=60000); v = pg.evaluate('({ ...PLANER.VORHOLEN.stand })'); was = v.pop('was'); ck('while one looks at the border the files of the garden come', v['alle'] > 40 and not v['fehlt'], v)
        # step 3: no service knows this village (all of them are out here), so it says so and lets one set things; a tree by hand, then on
        pg.wait_for_function('PLANER.teil && PLANER.teil.funde && !PLANER.teil.funde.zustand().sucht', timeout=60000); pg.wait_for_timeout(500); bild(pg, '4-gefunden')
        t = pg.inner_text('#tafel'); ck('step 3 comes although nothing answers, and says what is missing', 'Das habe ich gefunden' in t and 'Gelände' in t and 'Häuser' in t, t[:400])
        pg.get_by_role('button', name='Baum', exact=True).click(); pg.mouse.click(780, 300); pg.wait_for_timeout(200)
        n = pg.evaluate("PLANER.teil.paket().bestand.filter(d => d.typ === 'baum').length"); ck('a tree set by hand', n == 1, n)
        pg.get_by_role('button', name='Passt so, in 3D öffnen').click(); drin(pg)
        q = pg.evaluate("""was => { const V = new Set(was), E = performance.getEntriesByType('resource').filter(e => e.startTime < (window.PLANER_LADEZEIT || 1e9) && e.name.startsWith(location.origin)),
          mb = L => Math.round(L.reduce((s, e) => s + e.decodedBodySize, 0) / 1e4) / 100, N = E.filter(e => !V.has(e.name)); return { alle: mb(E), nicht: mb(N), was: N.sort((a, b) => b.decodedBodySize - a.decodedBodySize).slice(0, 8).map(e => e.name.replace(location.origin, '') + ' ' + e.decodedBodySize) }; }""", was)
        ck('… and they are nine tenths of what the garden waits for', q['nicht'] < 0.12 * q['alle'], q); rahmen(pg); bild(pg, '5-eigen-3d')
        ck('one\'s own border in 3D', pg.evaluate('JSON.stringify(SITE.garden)') == soll and len(json.loads(soll)) == 4, soll)
        ck('… and the tree in it', pg.evaluate("(GRUNDSTUECK.bestand || []).filter(d => d.typ === 'baum').length") == 1)
        ck('nothing of the other garden in the store', pg.evaluate(fremd) == 0 and pg.evaluate('GP_WACHE.verstoesse.length') == 0); ctx.close()
    if 'spaet' in nur:
        # OpenStreetMap answers last, often after somebody has clicked on already: what it knows (the ways of the garden) is waited for a moment; whoever clicks again goes at once
        ctx, pg = seite(b, ('namen',)); offen = []; ctx.route('**/api/interpreter*', lambda r: offen.append(r))
        def bis_schritt3():
            pg.goto(f'http://localhost:{port}/planer/neu.html#ort=50.9836,11.0276,18.8'); pg.reload(); pg.wait_for_function('window.PLANER && PLANER.karte.fertig() && !PLANER.sammler.laedt()', timeout=20000); pg.wait_for_timeout(500)
            pg.mouse.click(820, 330); pg.wait_for_function('PLANER.grenze.stand().zu', timeout=10000); pg.get_by_role('button', name='Das ist mein Grundstück').click()
            pg.wait_for_function("(document.querySelector('.gp-fu-notiz') || {}).textContent?.includes('kommen gleich dazu')", timeout=60000)
        weiter = lambda: pg.get_by_role('button', name='Passt so, in 3D öffnen').click()
        bis_schritt3(); weiter(); pg.wait_for_timeout(1200); t = pg.inner_text('.gp-fu-notiz')
        ck('a click before OpenStreetMap has answered: it says that the ways are waited for', '/neu.html' in pg.url and 'Augenblick' in t and len(offen) >= 1, [pg.url[-40:], t, len(offen)])
        o = pg.evaluate('PLANER.S.paket.ort'); P = pg.evaluate('PLANER.S.paket.grenze'); x, y = (sum(p[i] for p in P) / len(P) for i in (0, 1)); ll = lambda x, y: dict(lat=o['lat'] + y / 111320, lon=o['lon'] + x / (111320 * math.cos(math.radians(o['lat']))))
        antwort = json.dumps({'version': .6, 'elements': [{'type': 'way', 'id': 7, 'tags': {'highway': 'footway', 'surface': 'gravel'}, 'geometry': [ll(x - 4, y), ll(x, y + 1), ll(x + 4, y)]}]})
        for r in offen: r.fulfill(status=200, body=antwort, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'})
        pg.wait_for_url('**/garten.html?g=*', timeout=30000); pg.wait_for_function('window.GRUNDSTUECK', timeout=60000)
        w = pg.evaluate("[...(GRUNDSTUECK.bestand || []), ...(GRUNDSTUECK.umgebung.wege || [])].filter(d => /weg|pfad/.test(d.typ || d.art || '')).length"); ck('… and goes into 3D with them, without another click', w == 1, w)
        offen.clear(); bis_schritt3(); weiter(); pg.wait_for_timeout(300); weiter(); pg.wait_for_url('**/garten.html?g=*', timeout=4000); ck('a second click goes at once', '/garten.html' in pg.url)
        for r in offen: # (nobody is left who waits for these)
            try: r.abort()
            except Exception: pass
        ctx.close()
    ck.errors(errs); ck.done()
