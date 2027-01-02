# one garden of a colony of allotments, chosen on the map (docs/planer/schreber.md; Falko, 30.12.2026, 18:09): the register has the colony as one parcel, a click into it means the garden there. Its border
# comes from OpenStreetMap, where somebody has drawn it, or is read from the aerial photo by a small net. Everything here is made up (planer_karte_muster.py): a colony painted into the photo.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_schreber
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
from planer_schreber_muster import DREH, FARBEN, GAERTEN, SCHRAEG, dreh, ort
port = sys.argv[1]
OUT = lib.out('planer_schreber'); ck = lib.Checks('planer_schreber'); errs = []
URL = f'http://localhost:{port}/planer/neu.html'; LON, LAT = M.KOLONIE; K = math.cos(math.radians(LAT))

mitte = lambda P: (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P))
def drin(P, x, y): return sum((a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] for a, b in zip(P, P[1:] + P[:1])) % 2 == 1
def gleich(A, B):
    X, Y = [p[0] for p in A + B], [p[1] for p in A + B]; u = s = 0; y = min(Y)
    while y < max(Y):
        x = min(X)
        while x < max(X): a, b = drin(A, x, y), drin(B, x, y); u += a or b; s += a and b; x += .4
        y += .4
    return s / max(1, u)

def seite(b, aus=(), **kw):
    ctx = b.new_context(**{'viewport': {'width': 1280, 'height': 631}, 'bypass_csp': True, **kw}); G = M.route(ctx, aus); pg = ctx.new_page(); pg.set_default_timeout(60000)
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e))); pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    return ctx, pg, G
def ruhe(pg): pg.wait_for_function('PLANER.karte.fertig() && !PLANER.sammler.laedt()', timeout=30000); pg.wait_for_timeout(300)
stand = lambda pg: json.loads(pg.evaluate('JSON.stringify(PLANER.grenze.stand())'))
bild = lambda pg, n: pg.screenshot(path=os.path.join(OUT, n + '.png'))
sagt = lambda pg: pg.inner_text('#tafel')
def klick(pg, x, y):
    p = pg.evaluate("p => { const q = PLANER.karte.aufBild(p), r = PLANER.karte.el.getBoundingClientRect(); return [q[0] + r.left, q[1] + r.top]; }", list(ort(x, y))); pg.mouse.click(*p)
def gefunden(pg): pg.wait_for_function('(g => !g.sucht && !g.wartet && (g.garten || !g.P.length || g.S.length))(PLANER.grenze.stand())'); pg.wait_for_timeout(1500)
# the border on the screen in metres round the colony’s middle
def ring(pg): s = stand(pg); return [((p[0] - LON) * M.R * K * math.pi / 180, (p[1] - LAT) * M.R * math.pi / 180) for p in pg.evaluate("([o, P]) => P.map(p => PLANER.GRUNDGEO.grad(o, p[0], p[1]))", [s['o'], s['P']])]

M.EIN_STUECK[:] = [(LON, LAT, 120)]; M.BELAG[:] = [(LAT, LON, FARBEN)]; M.OSM = []
with lib.browser() as b:
    ctx, pg, G = seite(b); pg.goto(f'{URL}#ort={LAT},{LON},19.3', wait_until='load'); ruhe(pg)
    pg.wait_for_function("document.querySelector('#tafel').innerText.includes('Hier liegen Schrebergärten')"); bild(pg, '1-anlage')
    ck('over a colony the planner says so and asks for a click into one’s own', 'klick mitten hinein' in sagt(pg) and 'Welcher Garten ist es?' in sagt(pg), sagt(pg)[:200])
    werte = []
    for i, (wo, dx, dy) in enumerate([((0, 0), 0, 0), ((2, -1), 2, 4), ((-3, 1), -3, -5), ((1, 1), 1, 6)]):
        x, y = mitte(GAERTEN[wo]); d = dreh(dx, dy); pg.evaluate('p => PLANER.karte.zeige(p[0], p[1], 19.6, { sofort: true })', list(ort(x + 4, y - 3))); ruhe(pg); klick(pg, x + d[0], y + d[1]); gefunden(pg); s = stand(pg); werte.append(round(gleich(ring(pg), GAERTEN[wo]), 2) if s.get('garten') else 0); bild(pg, f'2-garten-{i + 1}')
    ck('a click finds the garden under it, wherever one clicks', min(werte) > .75, werte); t = sagt(pg)
    ck('it is a garden of its own: the words say so', s['garten']['wie'] == 'foto' and 'Welcher Garten ist es?' in t and 'Das ist mein Garten' in t and 'Vom Luftbild abgelesen' in t and 'Schrebergarten in der Anlage „Musterkolonie“' in t and 'Flurstück 9' not in t, t[:900])
    ck('near enough to see its hedges', pg.evaluate('PLANER.karte.ort().zoom') > 19.9, pg.evaluate('PLANER.karte.ort()'))
    x, y = mitte(GAERTEN[SCHRAEG]); pg.evaluate('p => PLANER.karte.zeige(p[0], p[1], 19.6, { sofort: true })', list(ort(x + 4, y - 3))); ruhe(pg); klick(pg, x, y); gefunden(pg); s = stand(pg); bild(pg, '2-garten-schraeg')
    ck('a garden a way cuts a corner off is found as well', gleich(ring(pg), GAERTEN[SCHRAEG]) > .85, [len(s['P']), round(gleich(ring(pg), GAERTEN[SCHRAEG]), 2)])
    ck('nobody’s name and no address leaves with the question', [q for a, q in G if a == 'osm'] and all('allotments' in q and 'name' not in q for a, q in G if a == 'osm'), [q for a, q in G if a == 'osm'][:1])

    # ---- another suggestion, the whole colony, back, by hand ----
    vor = s['P']; knopf = lambda t: pg.locator('.herkunft button', has_text=t)
    if s['garten']['n'] > 1: knopf('Anderer Vorschlag').click(); pg.wait_for_timeout(300); ck('„Anderer Vorschlag“ shows another one', stand(pg)['P'] != vor and stand(pg)['garten']['i'] == 1)
    knopf('Ganze Anlage').click(); pg.wait_for_function('!PLANER.grenze.stand().garten && PLANER.grenze.stand().S.length === 1'); s = stand(pg); pg.wait_for_timeout(600)
    ck('„Ganze Anlage“ takes the parcel', abs(s['flaeche'] - 57600) < 200 and 'mehrere Gärten der Schrebergartenanlage „Musterkolonie“' in sagt(pg), [s['flaeche'], sagt(pg)[:300]])
    x, y = mitte(GAERTEN[0, 0]); pg.evaluate('p => PLANER.karte.zeige(p[0], p[1], 20, { sofort: true })', list(ort(x, y))); ruhe(pg); klick(pg, x, y); gefunden(pg); s = stand(pg)
    ck('and a click into it means one garden again', bool(s.get('garten')) and gleich(ring(pg), GAERTEN[0, 0]) > .75, s['flaeche'])

    # ---- kept, and taken along into the garden ----
    fl = s['flaeche']; pg.wait_for_timeout(900); pg.goto('about:blank'); pg.goto(URL, wait_until='load'); pg.wait_for_function('window.PLANER && PLANER.grenze.stand().zu'); ruhe(pg); s = stand(pg); pg.wait_for_timeout(800)
    ck('after a reload it is still there', abs(s['flaeche'] - fl) < 1 and s['garten'] and 'Das ist mein Garten' in sagt(pg), [s['flaeche'], fl])
    P = json.loads(pg.evaluate("JSON.stringify(PLANER.grenze.paket().paket)")); q = [x for x in P['quellen'] if 'Grenze' in x['was']]
    ck('its source goes with it: read from the photo, and whose photo it is', len(q) >= 1 and 'Luftbild' in q[0]['was'] and 'GDI-Th' in q[0]['von'], q)
    knopf('Ganze Anlage').click(); pg.wait_for_function('!PLANER.grenze.stand().garten && PLANER.grenze.stand().S.length === 1'); ck('… and „Ganze Anlage“ still works then', abs(stand(pg)['flaeche'] - 57600) < 200, stand(pg)['flaeche'])
    ctx.close()

    # ---- somebody has drawn it into OpenStreetMap ----
    M.OSM = [{'type': 'way', 'id': 1, 'tags': {'allotments': 'plot', 'ref': '17'}, 'geometry': [dict(zip(('lon', 'lat'), ort(*p))) for p in GAERTEN[1, 0] + GAERTEN[1, 0][:1]]}]
    ctx, pg, G = seite(b); pg.goto(f'{URL}#ort={LAT},{LON},19.6', wait_until='load'); ruhe(pg); klick(pg, *mitte(GAERTEN[1, 0])); gefunden(pg); s = stand(pg); bild(pg, '3-osm')
    ck('drawn in OpenStreetMap: exactly that one, with its number', s['garten'] and s['garten']['wie'] == 'osm' and gleich(ring(pg), GAERTEN[1, 0]) > .97 and 'die Nummer 17' in sagt(pg), [s.get('garten'), sagt(pg)[:500]]); ctx.close(); M.OSM = []

    # ---- somebody searches the address of the colony: all of it is nobody’s garden, so nothing is taken, and the map goes near enough to see one’s own (a tester’s way on a phone, 2.1.2027) ----
    M.HAEUSER['musterweg 170'] = [M.haus(170, LAT, LON)]
    for wo, kw in (('laptop', {}), ('handy', {'viewport': {'width': 375, 'height': 629}, 'is_mobile': True, 'has_touch': True})):
        ctx, pg, G = seite(b, **kw); pg.goto(URL, wait_until='load'); pg.wait_for_function('window.PLANER'); pg.fill('.suche input', 'Musterweg 170'); pg.press('.suche input', 'Enter')
        pg.wait_for_function("(g => g.zu || document.querySelector('#tafel').innerText.includes('Hier liegen Schrebergärten'))(PLANER.grenze.stand())"); pg.wait_for_timeout(3500); ruhe(pg); s = stand(pg); t = sagt(pg); bild(pg, f'5-adresse-{wo}')
        ck(f'{wo}: the address of a colony takes no 57,600 m², it asks for one’s own garden', not s['P'] and 'Hier liegen Schrebergärten' in t and 'Welcher Garten ist es?' in t and pg.is_disabled('.unten .haupt'), [len(s['P']), t[:300]])
        u = pg.evaluate("(() => { const r = q => document.querySelector(q).getBoundingClientRect(), s = r('.rolle .satz'); return [s.top, s.bottom, r('.rolle').bottom, r('.werkzeug').top]; })()"); ck('… and that sentence can be read without scrolling', u[1] <= min(u[2], u[3]) + 1, u)
        z = pg.evaluate('PLANER.karte.ort()'); ck('… near enough to hit it', z['zoom'] >= 18.3 and abs(z['lat'] - LAT) < 1e-4 and abs(z['lon'] - LON) < 1e-4, z)
        x, y = mitte(GAERTEN[0, 0]); p = pg.evaluate("p => { const q = PLANER.karte.aufBild(p), r = PLANER.karte.el.getBoundingClientRect(); return [q[0] + r.left, q[1] + r.top]; }", list(ort(x, y))); (pg.touchscreen.tap if kw else pg.mouse.click)(*p); gefunden(pg); s = stand(pg); bild(pg, f'5-adresse-{wo}-garten')
        ck('… and one click there finds it', bool(s.get('garten')) and gleich(ring(pg), GAERTEN[0, 0]) > .75, [s['flaeche'], sagt(pg)[:200]])
        if kw: pg.set_viewport_size({'width': 320, 'height': 548}); pg.wait_for_timeout(500); bild(pg, '5-adresse-320'); ck('an iPhone that shows everything larger (320 points): nothing sticks out at the side', pg.evaluate('document.documentElement.scrollWidth') <= 320, pg.evaluate('document.documentElement.scrollWidth'))
        ctx.close()

    # ---- no photo: it is said, and one draws it oneself ----
    ctx, pg, G = seite(b, aus=('luftbild',)); pg.goto(f'{URL}#ort={LAT},{LON},19.6', wait_until='load'); pg.wait_for_function('window.PLANER && !PLANER.sammler.laedt()'); pg.wait_for_timeout(1500); klick(pg, *mitte(GAERTEN[1, 0])); pg.wait_for_function('PLANER.grenze.stand().S.length === 1 && !PLANER.grenze.stand().sucht'); pg.wait_for_timeout(300)
    ck('no photo: it is said', 'Das Luftbild kommt gerade nicht' in sagt(pg) and not stand(pg)['garten'], sagt(pg)[:500]); bild(pg, '4-ohne-luftbild')
    pg.locator('.herkunft button', has_text='Selbst zeichnen').click(); pg.wait_for_timeout(900); ck('… and drawing by hand is one click away', stand(pg)['art'] == 'zeichnen' and not stand(pg)['P'], stand(pg)['art']); ctx.close()

    # ---- the office’s parcels do not come (in Bavaria they are read from a picture, and not everywhere they can be): the photo is enough ----
    ctx, pg, G = seite(b, aus=('flur',)); pg.goto(f'{URL}#ort={LAT},{LON},19.6', wait_until='load'); pg.wait_for_function('window.PLANER && PLANER.karte.fertig()'); pg.wait_for_timeout(800); x, y = mitte(GAERTEN[1, 0]); klick(pg, x, y); pg.wait_for_function('PLANER.grenze.stand().garten', timeout=40000); s = stand(pg)
    ck('without a parcel of the office the garden is found all the same', gleich(ring(pg), GAERTEN[1, 0]) > .75 and s['garten']['name'] == 'Musterkolonie', [s['flaeche'], s['garten']]); ctx.close()

    # ---- a large parcel that no map calls a colony: somebody says that only a part of it is theirs ----
    M.KENNT[0] = False; ctx, pg, G = seite(b); pg.goto(f'{URL}#ort={LAT},{LON},19.6', wait_until='load'); ruhe(pg); x, y = mitte(GAERTEN[1, 0]); klick(pg, x, y); pg.wait_for_function('PLANER.grenze.stand().teilbar', timeout=40000); pg.wait_for_timeout(600); s = stand(pg); bild(pg, '6-teil-frage')
    ck('a large parcel no map calls a colony is taken whole, and it is asked whether only a part of it is the garden', abs(s['flaeche'] - 57600) < 200 and not s['garten'] and 'Ist nur ein Teil davon dein Garten?' in sagt(pg) and 'Das ist mein Grundstück' in sagt(pg), sagt(pg)[:500])
    knopf('Auf dem Luftbild suchen').click(); gefunden(pg); s = stand(pg); bild(pg, '7-teil')
    ck('the photo is asked there, too', s['garten'] and s['garten'].get('teil') and gleich(ring(pg), GAERTEN[1, 0]) > .75 and 'Ein Teil des Grundstücks' in sagt(pg) and 'Schrebergarten' not in sagt(pg), [s.get('garten'), sagt(pg)[:500]])
    P = json.loads(pg.evaluate("JSON.stringify(PLANER.grenze.paket().paket)")); ck('… but nobody says that it is an allotment', 'kleingarten' not in P or not P['kleingarten'], P.get('kleingarten'))
    x, y = mitte(GAERTEN[-1, 0]); klick(pg, x, y); pg.wait_for_function('(g => !g.sucht && g.garten)(PLANER.grenze.stand())'); pg.wait_for_timeout(1500); ck('another click into it means the garden there', gleich(ring(pg), GAERTEN[-1, 0]) > .75, stand(pg)['flaeche'])
    knopf('Ganzes Grundstück').click(); pg.wait_for_function('!PLANER.grenze.stand().garten && PLANER.grenze.stand().S.length === 1'); pg.wait_for_timeout(500); ck('„Ganzes Grundstück“ takes it whole again', abs(stand(pg)['flaeche'] - 57600) < 200 and 'Ist nur ein Teil davon' in sagt(pg), sagt(pg)[:300]); ctx.close(); M.KENNT[0] = True

    # ---- later another border: from the card of the garden back onto the map; what is planned stays at its place (ablage/aendern_rein.js; a large new piece of ground would be looked at first: planer_aendern) ----
    ctx, pg, G = seite(b); pg.goto(f'{URL}#ort={LAT},{LON},19.6', wait_until='load'); ruhe(pg); klick(pg, *mitte(GAERTEN[1, 0])); gefunden(pg)
    alt = json.loads(pg.evaluate("(async () => { const p = PLANER.grenze.paket({ id: 'g-spaeter', name: 'Unser Garten' }).paket; p.entwurf = { v: 1, stand: 1000, lager: { 'gbau-v1': JSON.stringify({ v: 1, items: [{ id: 1, typ: 'gartenbank', x: 1, y: 2 }] }) } }; const r = await PLANER.ABLAGE.schreib(p); return JSON.stringify(await PLANER.ABLAGE.lies(r.id)); })()"))
    pg.goto(f'http://localhost:{port}/planer/', wait_until='load'); pg.locator('.gp-blatt .gp-mehr').first.click(); pg.click('.gp-menue [data-tu=grenze]'); pg.wait_for_url('**/neu.html?aendern=*'); pg.wait_for_function('window.PLANER && PLANER.S.alt && PLANER.grenze.stand().zu'); ruhe(pg); s = stand(pg); bild(pg, '8-aendern')
    ck('„Grenze ändern“ shows the map with the border as it is, and says that the plan stays', abs(s['flaeche'] - sum(0.5 * (a[0] * c[1] - c[0] * a[1]) for a, c in zip(alt['grenze'], alt['grenze'][1:] + alt['grenze'][:1]))) < 0.6 and 'Grenze übernehmen' in sagt(pg) and 'bleibt an seinem Platz' in sagt(pg) and not s['kannZurueck'], [s['flaeche'], sagt(pg)[:300]])
    q = pg.evaluate("(([o, P]) => { const r = PLANER.karte.el.getBoundingClientRect(); return P.map(p => { const q = PLANER.karte.aufBild(PLANER.GRUNDGEO.grad(o, p[0], p[1])); return [q[0] + r.left, q[1] + r.top]; }); })([PLANER.grenze.stand().o, PLANER.grenze.stand().P])"); i = max(range(len(q)), key=lambda k: q[k][0] - q[k][1])
    pg.mouse.move(*q[i]); pg.mouse.down(); pg.mouse.move(q[i][0] + 14, q[i][1] - 11, steps=6); pg.mouse.up(); pg.wait_for_timeout(400); f2 = stand(pg)['flaeche']; bild(pg, '9-gezogen'); pg.route('**/garten.html*', lambda r: r.fulfill(body='<p>3D</p>', content_type='text/html'))
    pg.locator('button', has_text='Grenze übernehmen').click(); pg.wait_for_url('**/garten.html?g=*', timeout=30000); pg.goto(URL, wait_until='load'); pg.wait_for_function('window.PLANER'); neu = json.loads(pg.evaluate("(async id => JSON.stringify(await PLANER.ABLAGE.lies(id)))", alt['id']))
    fl = lambda P: sum(0.5 * (a[0] * c[1] - c[0] * a[1]) for a, c in zip(P, P[1:] + P[:1]))
    ck('a corner pulled and taken over: the same garden at the same spot, larger, with everything that was planned', neu and neu['ort'] == alt['ort'] and f2 > s['flaeche'] + 5 and abs(fl(neu['grenze']) - f2) < 0.6 and neu['name'] == 'Unser Garten' and neu['entwurf']['lager']['gbau-v1'] == alt['entwurf']['lager']['gbau-v1'] and neu['kleingarten']['name'] == 'Musterkolonie', [neu and neu['ort'], alt['ort'], f2, neu and fl(neu['grenze'])]); ctx.close()

    # ---- on a phone ----
    ctx, pg, G = seite(b, viewport={'width': 375, 'height': 629}, device_scale_factor=2, has_touch=True, is_mobile=True); pg.goto(f'{URL}#ort={LAT},{LON},19.6', wait_until='load'); ruhe(pg)
    x, y = mitte(GAERTEN[0, 0]); d = dreh(0, 6); x, y = x + d[0], y + d[1]; p = pg.evaluate("p => { const q = PLANER.karte.aufBild(p), r = PLANER.karte.el.getBoundingClientRect(); return [q[0] + r.left, q[1] + r.top]; }", list(ort(x, y))); pg.touchscreen.tap(*p); gefunden(pg); bild(pg, '5-handy')
    ck('a finger finds it as well, one sees it large enough, and nothing sticks out at the side', bool(stand(pg).get('garten')) and pg.evaluate('PLANER.karte.ort().zoom') > 18.6 and pg.evaluate('document.documentElement.scrollWidth <= innerWidth'), stand(pg).get('garten')); ctx.close()
ck.errors(errs); ck.done()
