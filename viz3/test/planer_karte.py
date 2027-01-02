# the general garden planner, steps 1 and 2 (docs/planer/karte.md): find a place, see it from above, take the parcels by click or draw the border, look at the numbers, go on. Every
# service is made up (planer_karte_muster.py: an invented village in Thuringia), so nothing is asked on the net; the real ones: planer_karte_dienste.py.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_karte
import sys, os, re, json, math, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
port = sys.argv[1]
OUT = lib.out('planer_karte'); ck = lib.Checks('planer_karte'); errs = []
URL = f'http://localhost:{port}/planer/neu.html'

def seite(b, aus=(), **kw):
    ctx = b.new_context(**{'viewport': {'width': 1280, 'height': 631}, 'bypass_csp': True, 'accept_downloads': True, **kw})
    G = M.route(ctx, aus); pg = ctx.new_page()
    pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    # (a service that is out says so on the console by itself)
    pg.on('console', lambda m: errs.append('CONSOLE ' + m.text) if m.type == 'error' and not (aus and 'Failed to load resource' in m.text) else None)
    return ctx, pg, G
def bild(pg, name): pg.screenshot(path=os.path.join(OUT, name + '.png'))
def ruhe(pg, ms=15000): pg.wait_for_function('PLANER.karte.fertig() && !PLANER.sammler.laedt() && !PLANER.namen.laedt()', timeout=ms); pg.wait_for_timeout(260)
def stand(pg): return json.loads(pg.evaluate('JSON.stringify(PLANER.grenze.stand())'))
# where a place of the map is in the window
def px(pg, lon, lat): return pg.evaluate("p => { const q = PLANER.karte.aufBild(p), r = PLANER.karte.el.getBoundingClientRect(); return [q[0] + r.left, q[1] + r.top]; }", [lon, lat])
def klick(pg, p): pg.mouse.move(p[0] - 3, p[1] - 2); pg.mouse.move(*p); pg.mouse.down(); pg.mouse.up(); pg.wait_for_timeout(60)
def zieh(pg, a, b):
    pg.mouse.move(*a); pg.mouse.down()
    for i in range(1, 9): pg.mouse.move(a[0] + (b[0] - a[0]) * i / 8, a[1] + (b[1] - a[1]) * i / 8)
    pg.mouse.up(); pg.wait_for_timeout(60)
# a finger that slides from a to b
def wisch(pg, a, b):
    c = pg.context.new_cdp_session(pg); t = lambda typ, *p: c.send('Input.dispatchTouchEvent', {'type': typ, 'touchPoints': [{'x': x, 'y': y} for x, y in p]})
    t('touchStart', a)
    for i in range(1, 9): t('touchMove', (a[0] + (b[0] - a[0]) * i / 8, a[1] + (b[1] - a[1]) * i / 8))
    t('touchEnd'); c.detach(); pg.wait_for_timeout(80)
def sagt(pg): return pg.inner_text('#tafel')
nah = lambda a, b, t: abs(a - b) <= t

with lib.browser() as b:
    # ---------------- the whole way ----------------
    ctx, pg, G = seite(b)
    pg.goto(URL, wait_until='load'); ruhe(pg); bild(pg, '1-wo')
    ck('step 1 asks where the garden is', 'Wo liegt dein Garten?' in sagt(pg))
    ck('nothing was searched before Enter', not [1 for a, u in G if a == 'suche'])
    ck('nothing to roll sideways at 1280 × 631', pg.evaluate('document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight'))
    pg.keyboard.type('Musterpark'); pg.wait_for_timeout(300)
    ck('typing alone asks nothing', not [1 for a, u in G if a == 'suche'])
    pg.keyboard.press('Enter'); pg.wait_for_function('PLANER.S.schritt === 2', timeout=20000); ruhe(pg); bild(pg, '2-luftbild')
    ck('one request to the search', len([1 for a, u in G if a == 'suche']) == 1)
    ck('a needle marks what was found', pg.evaluate('PLANER.karte.nadel()') == [11.0276, 50.9836])
    ck('two hits, readable', pg.locator('.treffer li:not(.oder) button').count() == 2 and pg.evaluate("getComputedStyle(document.querySelector('.treffer b')).color") != 'rgb(255, 255, 255)')
    o = pg.evaluate('PLANER.karte.ort()')
    ck('the map is there', nah(o['lat'], 50.9836, 1e-4) and nah(o['lon'], 11.0276, 1e-4) and o['zoom'] > 17, json.dumps(o))
    ck('the photo comes from Thuringia', any('geoportal-th.de' in u for a, u in G if a == 'luftbild') and not any('geoportal-th.de' not in u for a, u in G if a == 'luftbild'))
    q = pg.inner_text('.gk-quellen'); ck('the sources are named', 'GDI-Th' in q and 'OpenStreetMap' in q and 'Flurstücke' in q, q)
    pg.wait_for_function("document.querySelector('.gk-quellen').textContent.includes('Luftbild Mai 2024')", timeout=8000); ck('… and when the photo was taken, asked once', len([1 for a, u in G if a == 'tag']) == 1, [u for a, u in G if a == 'tag'])

    # ---------------- names of streets, numbers of houses ----------------
    pg.evaluate('PLANER.karte.zeige(11.0276, 50.9836, 18.8, { sofort: true })'); ruhe(pg); bild(pg, '2b-namen')
    N = lambda: json.loads(pg.evaluate("JSON.stringify(PLANER.namen.gezeigt().map(q => ({ art: q.art, text: q.text, winkel: q.winkel, p: PLANER.karte.aufBild([0, 0]) && PLANER.karte.ausWelt(q.w) })))"))
    L = N(); da = {q['text'] for q in L if q['art'] == 'strasse'}; nr = [q for q in L if q['art'] == 'nummer' and 0 < q['p'][0] < 930 and 0 < q['p'][1] < 580]
    ck('the photo carries the names of the streets and the numbers of the houses', len(da) >= 3 and da <= set(M.LAENGS + M.QUER) and len(nr) >= 20, json.dumps([sorted(da), len(nr)], ensure_ascii=False))
    ck('… from as few tiles as there are', 1 <= len([1 for a, u in G if a == 'namen']) <= 9 and len({u for a, u in G if a == 'namen'}) == len([1 for a, u in G if a == 'namen']))
    schalter = pg.get_by_role('button', name='Straßennamen und Hausnummern zeigen'); schalter.click(); pg.wait_for_timeout(100)
    ck('a switch takes them away', not N() and schalter.get_attribute('aria-pressed') == 'false')
    pg.get_by_role('button', name='Karte', exact=True).click(); pg.wait_for_timeout(100); ck('the map has names of its own: no switch there', not schalter.is_visible())
    pg.get_by_role('button', name='Luftbild', exact=True).click(); schalter.click(); ruhe(pg); ck('… and brings them back', len(N()) == len(L), [len(N()), len(L)])

    # ---------------- parcels by click ----------------
    # three parcels side by side in the middle of the picture, as the made-up register has them
    F = json.loads(pg.evaluate("""(() => { const m = [11.0276, 50.9836], L = [...PLANER.sammler.flaechen.values()].map(f => { const R = f.teile[0].aussen, k = [Math.min(...R.map(p => p[0])), Math.min(...R.map(p => p[1])), Math.max(...R.map(p => p[0])), Math.max(...R.map(p => p[1]))];
        return { id: f.id, nummer: f.nummer, R, m: [(k[0] + k[2]) / 2, (k[1] + k[3]) / 2], d: Math.hypot((k[0] + k[2]) / 2 - m[0], ((k[1] + k[3]) / 2 - m[1]) * 1.6) }; }); L.sort((a, b) => a.d - b.d); return JSON.stringify(L.slice(0, 12)); })()"""))
    a = F[0]; teilt = lambda p, q: sum(1 for x in p['R'] if any(math.hypot(x[0] - y[0], x[1] - y[1]) < 1e-7 for y in q['R']))
    nb = next(f for f in F[1:] if teilt(a, f) == 2)
    klick(pg, px(pg, *a['m'])); s = stand(pg)
    ck('… until there is a border', pg.evaluate('PLANER.karte.nadel()') is None)
    ck('a click takes a parcel', len(s['S']) == 1 and s['zu'] and len(s['P']) == 4 and nah(s['flaeche'], 816, 0.6), json.dumps([len(s['P']), s['flaeche']]))
    pg.mouse.move(*px(pg, *nb['m'])); pg.wait_for_timeout(120); bild(pg, '3-angeklickt')
    klick(pg, px(pg, *nb['m'])); s = stand(pg)
    ck('a second one beside it: one border round both', len(s['S']) == 2 and len(s['P']) == 4 and nah(s['flaeche'], 1632, 1.2), json.dumps([len(s['P']), s['flaeche']]))
    t = ' '.join(sagt(pg).split()); ck('the panel names area, number and what is entered officially', '1.632 m²' in t and 'Flurstück ' + a['nummer'] in t and 'Eingetragen sind 1.632 m²' in t, t[-420:])
    bild(pg, '4-zwei')
    ck('beside its buttons in the corner the map takes the mouse', pg.evaluate("(() => { const r = document.querySelector('.gk-knoepfe').getBoundingClientRect(); return document.elementFromPoint(r.left + 20, r.bottom - 20).tagName; })()") == 'CANVAS')
    pg.locator('.stuecke button').first.click(); s = stand(pg); ck('the cross in the list takes one away', len(s['S']) == 1 and nah(s['flaeche'], 816, 0.6), s['flaeche'])
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(60); s = stand(pg); ck('undo brings it back', len(s['S']) == 2)
    klick(pg, px(pg, *a['m'])); s = stand(pg); ck('a click on a chosen one takes it away', len(s['S']) == 1 and s['S'][0]['nummer'] == nb['nummer'])
    pg.get_by_role('button', name='Rückgängig').click(); s = stand(pg); ck('the button „Rückgängig“ does the same', len(s['S']) == 2)

    # ---------------- points and sides are dragged ----------------
    grad = lambda i: pg.evaluate("i => { const s = PLANER.grenze.stand(), e = 1e-6; const k = 111200 * Math.cos(s.o.lat * Math.PI / 180); return [s.o.lon + s.P[i][0] / k, s.o.lat + s.P[i][1] / 111253]; }", i)
    A = px(pg, *grad(0)); zieh(pg, A, [A[0] + 46, A[1] + 30]); s2 = stand(pg)
    ck('a corner is dragged', s2['hand'] and len(s2['P']) == 4 and abs(s2['flaeche'] - s['flaeche']) > 40, s2['flaeche'])
    bild(pg, '5-gezogen')
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(60); ck('… and back with one step', nah(stand(pg)['flaeche'], s['flaeche'], 0.01))
    A, B = px(pg, *grad(0)), px(pg, *grad(1)); m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]
    zieh(pg, m, [m[0] + 25, m[1] + 25]); s2 = stand(pg); ck('the plus in the middle of a side sets a new point', len(s2['P']) == 5, len(s2['P']))
    pg.mouse.click(m[0] + 25, m[1] + 25, button='right'); pg.wait_for_timeout(60); ck('a right click deletes it', len(stand(pg)['P']) == 4)
    pg.keyboard.press('Control+z'); pg.keyboard.press('Control+z'); pg.wait_for_timeout(60)
    v = [A[0] + (B[0] - A[0]) * 0.25, A[1] + (B[1] - A[1]) * 0.25]; l = math.hypot(B[0] - A[0], B[1] - A[1]); n = [(B[1] - A[1]) / l * 40, -(B[0] - A[0]) / l * 40]
    zieh(pg, v, [v[0] + n[0], v[1] + n[1]]); s2 = stand(pg); ck('a side is moved, the corners go along', len(s2['P']) == 4 and s2['hand'] and abs(s2['flaeche'] - s['flaeche']) > 100, s2['flaeche'])
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(60)
    # (dragging the map beside the border moves the map and leaves the border alone)
    vor = pg.evaluate('PLANER.karte.ort()'); zieh(pg, [1180, 560], [1100, 520]); ruhe(pg); ck('beside it the map is dragged', nah(stand(pg)['flaeche'], s['flaeche'], 0.01) and pg.evaluate('PLANER.karte.ort()')['lon'] > vor['lon'])

    # ---------------- on: the packet ----------------
    pg.get_by_role('button', name='Das ist mein Grundstück').click()
    pg.wait_for_function('PLANER.S.schritt === 3'); ruhe(pg); bild(pg, '6-gemerkt')
    p = json.loads(pg.evaluate('JSON.stringify(PLANER.S.paket)')); g = p['grenze']
    inhalt = sum(g[i][0] * g[(i + 1) % len(g)][1] - g[(i + 1) % len(g)][0] * g[i][1] for i in range(len(g))) / 2
    ck('the packet: counter-clockwise, its origin in the middle, true to size', nah(inhalt, 1632, 1.5) and abs(sum(q[0] for q in g)) < 0.1 and abs(sum(q[1] for q in g)) < 0.1, json.dumps([inhalt, g]))
    ck('… with the day of the photo', [q['stand'] for q in p['quellen'] if q['was'] == 'Luftbild'] == ['2024-05-02'], json.dumps(p['quellen'], ensure_ascii=False))
    ck('… with state, sources and licences', p['ort']['bundesland'] == 'TH' and {'Grenze, amtliche Flurstücke (ALKIS)', 'Luftbild'} <= {q['was'] for q in p['quellen']} and all(q['lizenz'] and q['link'] for q in p['quellen']), json.dumps(p['quellen'], ensure_ascii=False))
    ck('it has a name', p['name'] == 'Garten in Musterdorf', p['name'])
    # (step 3 is docs/planer/baeume.md; behind it the name and the file)
    pg.wait_for_function('PLANER.teil && PLANER.teil.funde && !PLANER.teil.funde.zustand().sucht', timeout=60000)
    a = pg.locator('.gp-schutz details'); a.first.wait_for(timeout=20000); t = a.locator('summary').inner_text(); ck('step 3 says which protected area the property reaches into, in one line', a.count() == 1 and t == 'Zum Teil im Landschaftsschutzgebiet „Musteraue“' and not a.locator('p').first.is_visible(), t)
    a.locator('summary').click(); t = a.locator('p').first.inner_text(); ck('… and with a click what that means, and the law', a.locator('p').first.is_visible() and 'Die Grenze kann einige Meter anders liegen' in t and 'brauchst du dort oft eine Erlaubnis' in t and a.locator('a').first.get_attribute('href') == 'https://www.gesetze-im-internet.de/bnatschg_2009/__26.html', t); bild(pg, '6-schutzgebiet')
    # (the finds are asked for a click by the map of this page, not by the sample map of probe/baeume.html)
    mitte = pg.evaluate("(() => { const r = PLANER.karte.el.getBoundingClientRect(), p = PLANER.teil.funde.zustand().auf(0, 0); return [p[0] + r.left, p[1] + r.top]; })()"); wahl = lambda: pg.evaluate('PLANER.teil.funde.zustand().wahl')
    pg.click('[data-wz=baum]'); klick(pg, mitte); n = pg.evaluate("PLANER.teil.funde.zustand().dinge.filter(d => d.quelle === 'hand').map(d => d.id)"); pg.keyboard.press('Escape'); pg.keyboard.press('Escape'); w = [wahl()]; klick(pg, mitte); w.append(wahl())
    ck('… and what lies there is chosen with a click', len(n) == 1 and w == [None, n[0]] and pg.locator('#tafel .gp-fu-titel').is_visible(), [n, w]); pg.keyboard.press('Escape')
    ring = lambda: pg.evaluate("getComputedStyle(PLANER.karte.el, '::after').content") != 'none'
    w = [ring()]; pg.keyboard.press('ArrowLeft'); w.append(ring()); pg.keyboard.press('ArrowRight'); ck('a ring round the map only for whoever moves it by keys, not for Esc after a click', w == [False, True], w)
    pg.get_by_role('button', name='Name ändern oder als Datei speichern').click(); pg.wait_for_function('PLANER.S.schritt === 4'); p = json.loads(pg.evaluate('JSON.stringify(PLANER.S.paket)')); ck('the border is the same behind step 3', p['grenze'] == g and p['name'] == 'Garten in Musterdorf')
    n = (p.get('nass') or {}).get('flaechen') or []; ck('… and the packet knows where a heavy rain gathers, with the source', [f['ab'] for f in n] == [.1, .3] and all(abs(v) < 40 for f in n for q in f['umriss'] for v in q) and [q['lizenz'] for q in p['quellen'] if 'Starkregen' in q['was']] == ['dl-de/by-2-0'], json.dumps(p.get('nass')))
    a = (p.get('schutz') or {}).get('gebiete') or [{}]; ck('… and which part of it is protected, with the source', len(a) == 1 and a[0].get('art') == 'lsg' and .1 < a[0].get('anteil', 0) < .9 and len(a[0].get('flaechen') or []) >= 1 and [q['lizenz'] for q in p['quellen'] if q['was'] == 'Schutzgebiete'] == ['CC BY 4.0'], json.dumps(p.get('schutz'), ensure_ascii=False))
    w = [urllib.parse.urlparse(u).path for a, u in G if a == 'natur']; ck('… the vector tiles have no such areas in Thuringia: that one comes from the federal agency, asked once for outlines and once for the middle', sorted(w) == ['/ogc/wfs/schutzgebiet', '/ogc/wms/schutzgebiet'] and [q['lizenz'] for q in p['quellen'] if q['was'] == 'Landschaftsschutzgebiete'] == ['GeoNutzV'], w)
    w = [u for a, u in G if a == 'wasser']; ck('… the map of waters was asked too, once: there is none here, and nothing stays unknown', len(w) == 1 and '/identify?' in w[0] and p['schutz'].get('fehlt') == [] and any('WasserBLIcK' in q['von'] for q in p['quellen']), [w, p['schutz'].get('fehlt')])
    w = [u for a, u in G if a == 'boden']; ck('… and the federal soil map what the ground is, once, by the neighbourhood', len(w) == 1 and p.get('boden') == {'art': 'lehm', 'ph': None, 'quelle': 'Bodenkarte', 'kalk': True, 'nass': 'grund'} and [q['lizenz'] for q in p['quellen'] if q['was'] == 'Boden'] == ['GeoNutzV'] and re.fullmatch(r'\d+\.\d{1,3},\d+\.\d{1,3}', urllib.parse.parse_qs(urllib.parse.urlparse(w[0]).query)['geometry'][0]), [w, p.get('boden')])
    with pg.expect_download() as d: pg.get_by_role('button', name='Als Datei speichern').click()
    datei = json.load(open(d.value.path(), encoding='utf8')); ck('saved as a file', datei == p and d.value.suggested_filename == 'Garten-in-Musterdorf.garten.json', d.value.suggested_filename)
    ck('nothing of the other garden touched', pg.evaluate('GP_WACHE.verstoesse.length') == 0 and not pg.evaluate("Object.keys(localStorage).filter(k => k.startsWith('pav-')).length"))
    pg.wait_for_timeout(500); pg.reload(wait_until='load'); ruhe(pg); s2 = stand(pg)
    ck('the border is still there after loading the page again', len(s2['S']) == 2 and nah(s2['flaeche'], 1632, 1.2) and pg.evaluate('PLANER.S.schritt') == 2)
    daten = ('https://sgx.geodatenzentrum.de/', 'https://tiles.mapterhorn.com/', 'https://s3.amazonaws.com/elevation-tiles-prod/', 'https://overpass.private.coffee/', 'https://ovp.dresel.systems/', 'https://archive-api.open-meteo.com/')   # (what step 3 asks: docs/planer/daten.md, klima.md)
    f = [u for a, u in G if a == 'fremd' and not u.startswith(daten)]; ck('no other address was asked', not f, json.dumps(f[:4]))
    ctx.close()

    # ---------------- drawing ----------------
    ctx, pg, G = seite(b)
    pg.goto(URL + '#ort=50.9836,11.0276,18.8', wait_until='load'); ruhe(pg)
    ck('a link with a place opens there', pg.evaluate('PLANER.S.schritt') == 2)
    pg.get_by_role('button', name='Selbst zeichnen').click()
    E = [[600, 180], [980, 200], [1000, 460], [620, 440]]
    pg.keyboard.down('Alt')
    for q in E[:3]: klick(pg, q)
    pg.mouse.move(700, 470); pg.wait_for_timeout(120); bild(pg, '7-zeichnen'); s = stand(pg); ck('three corners set, still open', len(s['P']) == 3 and not s['zu'] and s['umfang'] > 50, json.dumps([len(s['P']), s['umfang']]))
    klick(pg, E[3]); klick(pg, [E[0][0] + 4, E[0][1] + 3]); pg.keyboard.up('Alt'); s = stand(pg)
    mpp = pg.evaluate('PLANER.karte.meterProPx()'); soll = abs(sum(E[i][0] * E[(i + 1) % 4][1] - E[(i + 1) % 4][0] * E[i][1] for i in range(4)) / 2) * mpp * mpp
    ck('a click on the first point closes it, the area is right', s['zu'] and len(s['P']) == 4 and nah(s['flaeche'], soll, soll * 0.002), json.dumps([s['flaeche'], soll]))
    pg.mouse.move(790, 320); pg.wait_for_timeout(100); bild(pg, '8-gezeichnet')
    pg.keyboard.down('Alt'); zieh(pg, E[1], [560, 320]); pg.keyboard.up('Alt'); s = stand(pg); bild(pg, '9-kreuzt')
    ck('crossing sides are said and stop the way on', s['kreuzt'] and 'kreuzen sich' in sagt(pg) and pg.get_by_role('button', name='Das ist mein Grundstück').is_disabled())
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(60)
    pg.get_by_role('button', name='Neu anfangen').click(); ck('„Neu anfangen“ clears it', not stand(pg)['P'])
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(60); ck('… and can be taken back', len(stand(pg)['P']) == 4)
    # points snap to the official corners
    pg.get_by_role('button', name='Neu anfangen').click()
    R = pg.evaluate("(() => { const b = PLANER.sammler.bei(...PLANER.karte.vomBild([420, 280])); return b && b.t.aussen; })()")
    if R:
        P = [px(pg, *c) for c in R[:3]]
        for q in P: klick(pg, [q[0] + 4, q[1] - 3])
        s = stand(pg); l = math.hypot(s['P'][1][0] - s['P'][0][0], s['P'][1][1] - s['P'][0][1]); ck('points snap to official corners', nah(l, 24, 0.02) or nah(l, 34, 0.02), l)
    else: ck('points snap to official corners', False, 'no parcel there')
    ctx.close()

    # ---------------- Bavaria: only a picture of the parcels, read off by click ----------------
    ctx, pg, G = seite(b); pg.goto(URL + '#ort=48.14305,11.58010,18.8', wait_until='load'); ruhe(pg); bild(pg, '9c-bayern')
    ck('Bavaria: the lines come as a picture, and it is said', len([1 for a, u in G if a == 'parzellen']) >= 2 and 'Kartenbild' in sagt(pg), sagt(pg)[:260])
    M0 = json.loads(pg.evaluate('JSON.stringify(PLANER.karte.vomBild([460, 300]))')); e, n = M.utm(*M0, 32)
    i, j = math.floor(e / M.BX), math.floor(n / M.BY); x0, y0 = i * M.BX, j * M.BY   # (the block of parcels there)
    wo = lambda x, y: px(pg, *pg.evaluate('p => PLANER.GRUNDGEO.utmGrad(p[0], p[1], 32)', [x, y]))
    klick(pg, wo(x0 + 12, y0 + 12)); pg.wait_for_function('PLANER.grenze.stand().S.length === 1', timeout=20000); s = stand(pg)
    ck('a click reads one off the picture', s['zu'] and len(s['P']) == 4 and nah(s['flaeche'], 816, 6) and s['S'][0].get('gelesen'), json.dumps([len(s['P']), s['flaeche']]))
    klick(pg, wo(x0 + 36, y0 + 14)); pg.wait_for_function('PLANER.grenze.stand().S.length === 2', timeout=20000); ruhe(pg); s = stand(pg); bild(pg, '9d-bayern-zwei')
    ck('its neighbour joins', len(s['P']) == 4 and nah(s['flaeche'], 1632, 10), json.dumps([len(s['P']), s['flaeche']]))
    t = sagt(pg); ck('nothing official is claimed', 'Amtlich' not in t and 'abgelesen' in t and '?' not in t.replace('Grundstück ist es?', '').replace('dazu?', '').replace('Wo?', ''), t)
    klick(pg, wo(x0 + 36, y0 + 20)); s = stand(pg); ck('a second click takes it away again', len(s['S']) == 1)
    pg.get_by_role('button', name='Das ist mein Grundstück').click(); pg.wait_for_function('PLANER.S.schritt === 3'); ruhe(pg); q = json.loads(pg.evaluate('JSON.stringify(PLANER.S.paket.quellen)'))
    ck('the packet says so, too', any('abgelesen' in a['was'] and 'Bayerische Vermessungsverwaltung' in a['von'] for a in q), json.dumps(q, ensure_ascii=False))
    # (of its flood plains the state shows a hatched picture, the other areas of water lie on the federal map)
    def liegt(pg, name):
        pg.wait_for_function('PLANER.teil && PLANER.teil.funde && !PLANER.teil.funde.zustand().sucht', timeout=60000); a = pg.locator('.gp-schutz details'); a.first.wait_for(timeout=20000); pg.wait_for_timeout(800); t = a.locator('summary').all_inner_texts(); a.first.locator('summary').click(); mehr = a.first.locator('p').first.inner_text(); bild(pg, name)
        pg.get_by_role('button', name='Name ändern oder als Datei speichern').click(); pg.wait_for_function('PLANER.S.schritt === 4'); return t, mehr, json.loads(pg.evaluate('JSON.stringify(PLANER.S.paket)'))
    t, mehr, p = liegt(pg, '9e-bayern-hochwasser'); S = p['schutz']; w = sorted(urllib.parse.urlparse(u).hostname for a, u in G if a == 'wasser')
    ck('Bavaria: the hatched flood plain is read off its picture, half of the property lies in it', t == ['Zum Teil im Überschwemmungsgebiet'] and [g['art'] for g in S['gebiete']] == ['usg'] and .3 < S['gebiete'][0]['anteil'] < .7 and S['fehlt'] == [], [t, S])
    ck('… one question to each of the two maps, both are named', w == ['geoportal.bafg.de', 'www.lfu.bayern.de'] and {'Überschwemmungsgebiete': 'CC BY-SA 4.0', 'Wasserschutzgebiete': 'CC BY 4.0'}.items() <= {a['was']: a['lizenz'] for a in p['quellen']}.items(), [w, p['quellen']])
    ctx.close()

    # ---------------- Baden-Württemberg: two maps of its own for the water; and the federal agency does not answer ----------------
    ctx, pg, G = seite(b, aus=('natur',)); pg.goto(URL + '#ort=48.80450,9.20750,18.8', wait_until='load'); ruhe(pg); klick(pg, (470, 330)); pg.wait_for_function('PLANER.grenze.stand().S.length === 1', timeout=20000)
    pg.get_by_role('button', name='Das ist mein Grundstück').click(); pg.wait_for_function('PLANER.S.schritt === 3'); t, mehr, p = liegt(pg, '9f-baden-wuerttemberg'); S = p['schutz']; w = {urllib.parse.urlparse(u).hostname for a, u in G if a == 'wasser'}
    ck('Baden-Württemberg: flood plain and water protection area from its own maps, the zone read out of its words', p['ort']['bundesland'] == 'BW' and t == ['Zum Teil im Überschwemmungsgebiet'] and [[g['art'], g['name'], g.get('zone')] for g in S['gebiete']] == [['usg', '', None], ['wsg', 'Musterquellen', 'III']] and .3 < S['gebiete'][0]['anteil'] < .7 and w == {'rips-gdi.lubw.baden-wuerttemberg.de'}, [t, S, sorted(w)])
    ck('… with a click the second one, too', 'Auch im Wasserschutzgebiet „Musterquellen“, Zone III.' in mehr, mehr)
    ck('no word from the federal agency: that stays unknown (and the healing springs, of which there is no map), and it is not named as a source', S['fehlt'] == ['lsg', 'hqs'] and len([1 for a, u in G if a == 'natur']) == 2 and not any('BfN' in a['von'] for a in p['quellen']) and any('LUBW' in a['von'] for a in p['quellen']), p['quellen'])
    ctx.close()

    # ---------------- an address with its house number: what the land register says of it ----------------
    ctx, pg, G = seite(b); pg.goto(URL, wait_until='load')
    def waehlt(t, *nummern):
        pg.fill('input[name=q]', t + ', Musterdorf'); pg.keyboard.press('Enter')
        pg.wait_for_function('n => { const s = PLANER.grenze.stand(); return !s.wartet && s.S.map(f => f.nummer).sort().join() === n; }', arg=','.join(sorted(nummern)), timeout=20000)
        pg.wait_for_timeout(700); ruhe(pg); return stand(pg), ' '.join(sagt(pg).split())
    im_bild = "(() => { const [w, s, o, n] = PLANER.grenze.kasten(), a = PLANER.karte.aufBild([w, n]), b = PLANER.karte.aufBild([o, s]), r = PLANER.karte.el.getBoundingClientRect(); return a[0] >= 0 && a[1] >= 0 && b[0] <= r.width && b[1] <= r.height; })()"
    s, t = waehlt('Musterweg 96', '192'); bild(pg, '9b-adresse'); z = pg.evaluate('PLANER.karte.ort().zoom')
    ck('an address takes the parcel the land register names it with', s['zu'] and nah(s['flaeche'], 816, 0.6), json.dumps(s['adresse']))
    ck('… the panel says so, and that the border is official', 'Laut Kataster ist das Musterweg 96.' in t and 'Amtliche Grenze' in t and 'Vermutung' not in t and 'geändert' not in t, t[-520:])
    ck('a parcel that fits stays as near as the address is shown', pg.evaluate(im_bild) and z >= 18, z)
    s, t = waehlt('Musterweg 3', '196'); ck('… and the next address, another one, not both', 'Musterweg 3.' in t and 'Musterweg 96.' not in t, t[-420:])
    s, t = waehlt('Musterweg 97', '193', '194'); bild(pg, '9b-zwei')
    ck('a property of two parcels: both at once, one border round them', len(s['P']) == 4 and nah(s['flaeche'], 1632, 1.2) and 'gehören 2 Flurstücke zu Musterweg 97' in t, json.dumps([s['flaeche'], t[-420:]], ensure_ascii=False))
    sicht = "(() => { const b = document.querySelector('.werkzeug').getBoundingClientRect(), u = document.querySelector('.unten').getBoundingClientRect(); return b.height > 20 && b.bottom <= u.top + 1 && b.top > 300; })()"
    ck('… and the way back stays in sight, however long the panel', pg.evaluate(sicht))
    pg.get_by_role('button', name='Rückgängig').click(); ck('… and one step back takes both away', len(stand(pg)['P']) == 0); pg.get_by_role('button', name='Wiederholen').click(); ck('… one forward brings both back', len(stand(pg)['S']) == 2)
    s, t = waehlt('Musterweg 95', '191'); ck('OpenStreetMap has the house on the road: the right parcel all the same', 'Laut Kataster ist das Musterweg 95.' in t, t[-420:])
    s, t = waehlt('Musterweg 2', '195'); bild(pg, '9b-strasse'); z = pg.evaluate('PLANER.karte.ort().zoom')
    ck('OpenStreetMap knows the street but not the house: found by its official point, and shown from near', 'Laut Kataster ist das Musterweg 2.' in t and z >= 18.5 and pg.evaluate(im_bild), json.dumps([z, t[-420:]], ensure_ascii=False))
    # two places of that name: the first one is shown, the other one stays on offer until the person has made it theirs
    s, t = waehlt('Zweimal 96', '192'); T2 = pg.locator('.treffer button:visible'); bild(pg, '9b-zweimal')
    ck('two places are found: the other one stays on offer below the search', T2.count() == 1 and 'Musterweg 3' in T2.inner_text(), T2.all_inner_texts())
    T2.click(); pg.wait_for_function("PLANER.grenze.stand().S.map(f => f.nummer).join() === '196'", timeout=20000); ruhe(pg); ck('… one click leads there', 'Laut Kataster ist das Musterweg 3.' in ' '.join(sagt(pg).split()) and T2.count() == 1 and 'Musterweg 96' in T2.inner_text(), T2.all_inner_texts())
    s, t = waehlt('Musterweg 2', '195'); ck('one place only: no list', T2.count() == 0, T2.all_inner_texts())
    # changed by hand: neither the address nor the area of the land register stands for it any more
    c = px(pg, *pg.evaluate('(() => { const s = PLANER.grenze.stand(); return PLANER.GRUNDGEO.grad(s.o, ...s.P[0]); })()')); zieh(pg, c, [c[0] + 30, c[1] - 26]); t = ' '.join(sagt(pg).split()); bild(pg, '9b-geaendert')
    ck('a corner dragged: „von dir geändert“, and nothing official is claimed for it', 'von dir geändert' in t and 'Laut Kataster' not in t and 'Eingetragen sind' not in t, t[-420:])
    pg.keyboard.press('Control+z'); pg.wait_for_timeout(80); ck('… and back again with one step', 'Laut Kataster ist das Musterweg 2.' in ' '.join(sagt(pg).split()))
    s, t = waehlt('Musterweg 8', '201'); bild(pg, '9b-ungenau')
    ck('the area entered and the map do not agree: it is said', 'Eingetragen sind 856 m², 40 m² mehr' in t and 'ungenau' in t, t[-520:])
    # a large parcel (a castle's garden) round a house: all of it is shown, not the corner with the house
    pg.evaluate("(() => { const F = PLANER.sammler.flaechen, f = PLANER.sammler.bei(11.0277, 50.98365).f; window.klein = f; F.set(f.id, { ...f, flaeche: 85000, teile: [{ aussen: [[11.0227, 50.9826], [11.0279, 50.9826], [11.0279, 50.9847], [11.0227, 50.9847]], innen: [] }] }); })()")
    s, t = waehlt('Musterweg 96', '192'); bild(pg, '9c-gross')
    ck('a guessed parcel larger than the picture: the map steps back until all of it is seen', s['flaeche'] > 80000 and pg.evaluate(im_bild), json.dumps([s['flaeche'], pg.evaluate('PLANER.karte.ort()')]))
    pg.evaluate('PLANER.sammler.flaechen.set(klein.id, klein)'); s, t = waehlt('Musterweg 3', '196')
    klick(pg, px(pg, 11.0285, 50.98365 - 0.0003)); s = stand(pg); t = ' '.join(sagt(pg).split())
    ck('a parcel added by hand: still an official border, but no longer „Musterweg 3“', len(s['S']) == 2 and 'Amtliche Grenze' in t and 'Laut Kataster' not in t, json.dumps([len(s['S']), t[-420:]], ensure_ascii=False))
    pg.fill('input[name=q]', 'Musterweg 96, Musterdorf'); pg.keyboard.press('Enter'); pg.wait_for_timeout(1500); ruhe(pg); n = [f['nummer'] for f in stand(pg)['S']]; ck('a border the person has worked on is left alone', sorted(n) == ['195', '196'], n)
    ctx.close()
    # somebody who cannot wait (the rehearsal, 31.12.2026: a click on the way broke the journey off, he stood somewhere between Germany and his house and nothing was chosen): whatever he does with the
    # map, he is there at once and his parcel is taken; what he pressed on the way is no click on what lies there now
    EILE = """was => new Promise(ok => { const K = PLANER.karte, cv = K.el.querySelector('canvas'), r = cv.getBoundingClientRect(), x = r.left + 0.7 * r.width, y = r.top + 0.6 * r.height, L = []; K.hoer('klick', () => L.push(1));
      const ev = (t, dx = 0) => cv.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, clientX: x + dx, clientY: y, button: 0 })), tipp = () => (ev('pointerdown'), ev('pointerup'));
      const T = { tipp, doppelt: () => (tipp(), tipp(), cv.dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: x, clientY: y }))), rad: () => { for (let i = 0; i < 6; i++) cv.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: x, clientY: y, deltaY: -240 })); },
        zug: () => (ev('pointerdown'), ev('pointermove', -30), ev('pointermove', -60), ev('pointerup', -60)), knopf: () => K.el.querySelectorAll('.gk-seg.auf button')[1].click() };
      const los = () => { const z = K.ort().zoom; if (!(z > 8 && z < 17)) return requestAnimationFrame(los); T[was](); ok([z, K.ort().zoom, L.length]); }; los(); })"""
    for was, wer in (('tipp', 'a tap'), ('doppelt', 'an impatient double tap'), ('rad', 'the wheel'), ('zug', 'a drag'), ('knopf', 'the button „−“')):
        ctx, pg, G = seite(b); pg.goto(URL, wait_until='load'); pg.fill('input[name=q]', 'Musterweg 96, Musterdorf'); pg.keyboard.press('Enter'); z = pg.evaluate(EILE, was)
        pg.wait_for_function("(s => !s.wartet && s.S.length > 0)(PLANER.grenze.stand())", timeout=20000); pg.wait_for_timeout(700); ruhe(pg); n = [f['nummer'] for f in stand(pg)['S']]
        ck(f'{wer} on the way to an address: there at once, no click, and the parcel of the address is taken', z[0] < 17 and z[1] >= 18 and z[2] == 0 and n == ['192'] and pg.evaluate('PLANER.S.schritt') == 2, [z, n]); ctx.close()
    # (any other flight stops under the hand, and the click counts: who takes a second parcel does not wait until the map has settled)
    ctx, pg, G = seite(b); pg.goto(URL + '#ort=50.98365,11.0277,19', wait_until='load'); ruhe(pg)
    z = pg.evaluate("""() => new Promise(ok => { const K = PLANER.karte, cv = K.el.querySelector('canvas'), r = cv.getBoundingClientRect(), L = []; K.hoer('klick', () => L.push(1)); const p = K.zeige(11.0277, 50.98365, 16.5);
      const los = () => { const z = K.ort().zoom; if (z > 18.9) return requestAnimationFrame(los); for (const t of ['pointerdown', 'pointerup']) cv.dispatchEvent(new PointerEvent(t, { bubbles: true, pointerId: 7, clientX: r.left + 300, clientY: r.top + 200, button: 0 })); p.then(da => ok([z, K.ort().zoom, L.length, da])); }; los(); })""")
    ck('any other flight stops where it is, the click counts, and who waited for the arrival hears of it', abs(z[0] - z[1]) < 1e-6 and z[2:] == [1, False], z); ctx.close()
    # a state whose land register names no addresses: the official point of the house number; that one missing, too: a guess, and it is called one
    ctx, pg, G = seite(b, aus=('lage',)); pg.goto(URL, wait_until='load'); s, t = waehlt('Musterweg 96', '192'); ck('no addresses in the land register: the official point decides, and it is said', 'Hier liegt der amtliche Adresspunkt von Musterweg 96.' in t and 'Amtliche Grenze' in t, t[-420:]); ctx.close()
    ctx, pg, G = seite(b, aus=('lage', 'namen')); pg.goto(URL, wait_until='load'); s, t = waehlt('Musterweg 96', '192'); bild(pg, '9d-vermutung'); ck('no official point either: only a guess, and it is called one', 'Nur eine Vermutung.' in t and 'Laut OpenStreetMap liegt hier Musterweg 96.' in t and 'Laut Kataster' not in t, t[-420:]); ctx.close()

    # ---------------- services that do not answer ----------------
    # right above a house a single box of parcels (240 m) is all that is asked for: when that one does not come it has to be said for good, too
    ctx, pg, G = seite(b, aus=('flur',)); pg.goto(URL, wait_until='load'); pg.wait_for_function('window.PLANER', timeout=20000)
    o = pg.evaluate("(() => { const G = PLANER.GRUNDGEO, [e, n] = G.utm(11.0277, 50.98365, 32), m = v => (Math.floor(v / 240) + 0.5) * 240; return G.utmGrad(m(e), m(n), 32); })()")
    pg.goto(f'{URL}#ort={o[1]:.6f},{o[0]:.6f},19.6'); pg.wait_for_function("(PLANER.sammler.stand('TH') || {}).schlecht > 0 && !PLANER.sammler.laedt()", timeout=20000); pg.wait_for_timeout(500)
    satz = pg.inner_text('.rolle > p:not(.meldung):not(.leise)'); n = pg.evaluate("PLANER.sammler.stand('TH').schlecht")
    ck('parcels out: the panel says it even when only one box was asked for', n == 1 and 'antworten gerade nicht' in satz, [n, satz]); ctx.close()

    ctx, pg, G = seite(b, aus=('luftbild', 'flur', 'suche'))
    pg.goto(URL + '#ort=50.9836,11.0276,18.8', wait_until='load'); pg.wait_for_selector('.gk-hinweis:not([hidden])', timeout=20000); pg.wait_for_timeout(1500); bild(pg, '10-ausfall')
    ck('no photo: it is said, and the map is there', 'Das Luftbild in Thüringen antwortet gerade nicht' in pg.inner_text('.gk-hinweis') and pg.evaluate("(() => { const c = PLANER.karte.el.querySelector('canvas'), x = document.createElement('canvas'); return PLANER.karte.fertig() && c.width > 0; })()"))
    ck('no parcels: draw it yourself', 'antworten gerade nicht' in sagt(pg), sagt(pg)[:300])
    klick(pg, (470, 330)); ck('… and a click says the same, not that there is no parcel', 'kein Flurstück' not in sagt(pg) and sagt(pg).count('antworten gerade nicht') == 2, sagt(pg)[:400])
    pg.fill('input[name=q]', 'Musterdorf'); pg.keyboard.press('Enter'); pg.wait_for_selector('.suche .meldung:not([hidden])', timeout=20000)
    ck('no search: it is said, coordinates still work', 'Ortssuche antwortet gerade nicht' in pg.inner_text('.suche .meldung'))
    pg.fill('input[name=q]', '51,0500 13,7400'); pg.keyboard.press('Enter'); pg.wait_for_function('Math.abs(PLANER.karte.ort().lon - 13.74) < 1e-4', timeout=20000)
    ck('coordinates lead to Dresden', True)
    ctx.close()
    # a colony of allotments is one large parcel in the register (here two): it is said, one draws one's own garden, near enough to see its hedges
    ctx, pg, G = seite(b); lon, lat = M.KOLONIE
    pg.goto(f'{URL}#ort={lat},{lon},18.6', wait_until='load'); ruhe(pg); da = lambda: pg.locator('.herkunft:not([hidden]) button').count()
    klick(pg, px(pg, lon - .0001, lat)); ruhe(pg); eins = [len(stand(pg)['S']), da()]
    klick(pg, px(pg, lon + .0002, lat)); ruhe(pg); pg.wait_for_selector('.herkunft button', timeout=15000); s = sagt(pg); bild(pg, '12-kolonie')
    ck('a colony of allotments: said for the large parcel, not for a small one', eins == [1, 0] and 'mehrere Gärten der Schrebergartenanlage „Musterkolonie“' in s, [eins, s[:500]])
    pg.click('.herkunft button'); pg.wait_for_function('PLANER.karte.ort().zoom > 19.9', timeout=20000); st = stand(pg); o = pg.evaluate('PLANER.karte.ort()')
    ck('… and one draws one’s own garden there, near by', not st['P'] and pg.get_attribute('.wahl button:nth-child(2)', 'aria-pressed') == 'true' and not da() and nah(o['lon'], lon + .0002, 1e-4), [st['P'], o])
    ctx.close()
    # a photo service that takes the question and never answers must not hold up the map below it
    ctx, pg, G = seite(b, aus=('luftbild-haengt',))
    pg.goto(URL + '#ort=50.9836,11.0276,18.8', wait_until='domcontentloaded'); pg.wait_for_timeout(2500)   # („load“ waits for the pictures, too)
    n = len([1 for a, u in G if a == 'karte' and '/19/' in u]); ck('a photo that hangs: the map comes all the same', n >= 12, n)
    pg.wait_for_selector('.gk-hinweis:not([hidden])', timeout=9000); ck('… and it is said', 'lässt auf sich warten' in pg.inner_text('.gk-hinweis'), pg.inner_text('.gk-hinweis'))
    G.los(); ctx.close()
    # a photo service that wants to be asked another way (its layer has a new name, no Web Mercator): it is asked what it has, once, and the photo comes
    ctx, pg, G = seite(b, aus=('luftbild-anders',))
    pg.goto(URL + '#ort=50.9836,11.0276,18.8', wait_until='domcontentloaded'); da = 0
    for _ in range(40):
        pg.wait_for_timeout(250); da = len([1 for a, u in G if a == 'luftbild' and 'LAYERS=dop20_neu&' in u])
        if da >= 6: break
    ruhe(pg); bild(pg, '12-anders'); ck('a photo service that wants to be asked another way is asked what it has, once', [a for a, _ in G].count('auskunft') == 1 and da >= 6, [a for a, _ in G].count('auskunft'))
    ck('… and the photo is there, no complaint', pg.locator('.gk-hinweis').is_hidden() and pg.evaluate('PLANER.karte.fertig()'), pg.evaluate("document.querySelector('.gk-hinweis').textContent"))
    r = pg.evaluate("PLANER.karte.bild({ ort: { lat: 50.9836, lon: 11.0276 }, kasten: [-20, -20, 20, 20], mProPx: 0.2 }).then(r => [r.land, r.data.width, ...r.data.data.slice(0, 3)])"); ck('… as pixels, too', r[:2] == ['TH', 200] and 90 < r[2] < 115, r)
    ctx.close()
    # ---------------- a phone: the sources lie on a quarter of the map at first. Who taps there means the garden beneath, not the office whose link it is ----------------
    ctx, pg, G = seite(b, viewport={'width': 375, 'height': 629}, is_mobile=True, has_touch=True); neu = []; ctx.on('page', lambda p: neu.append(p))
    pg.goto(URL + '#ort=50.9836,11.0276,19', wait_until='load'); pg.wait_for_function("window.PLANER && PLANER.S.schritt === 2 && document.querySelector('.gk-lang').textContent.length > 60")
    r = pg.evaluate("(r => [r.x + r.width / 2, r.y + r.height / 2, r.height])(document.querySelector('.gk-lang').getBoundingClientRect())"); liegt = pg.evaluate("([x, y]) => { const e = document.elementFromPoint(x, y); return [!!e.closest('.gk-quellen'), !!e.closest('#karte, .gk, canvas')]; }", r[:2])
    pg.touchscreen.tap(*r[:2]); pg.wait_for_function("document.querySelector('.gk-quellen').classList.contains('zu')", polling=60)
    ck('a tap on the sources that came by themselves goes through to the map, and they fold with it', r[2] > 20 and not neu and liegt == [False, True], [r, liegt, len(neu)]); ctx.close()
    # ---------------- a phone: fingers instead of a mouse, and a map only as tall as the panel leaves it ----------------
    ctx, pg, G = seite(b, viewport={'width': 390, 'height': 780}, is_mobile=True, has_touch=True)
    pg.goto(URL + '#ort=50.9836,11.0276,19', wait_until='load'); pg.wait_for_function('PLANER.S.schritt === 2'); ruhe(pg)
    ck('on a phone nobody is asked to click', 'Tipp auf dein Grundstück' in sagt(pg) and 'lick' not in sagt(pg), sagt(pg)[:300])
    pg.wait_for_function("document.querySelector('.gk-quellen').classList.contains('zu')", timeout=12000); h = pg.evaluate("document.querySelector('.gk-quellen').offsetHeight")
    ck('on a phone the sources fold into one line after they have been read', h <= 30 and 'BKG' in pg.inner_text('.gk-quellen'), h); pg.locator('.gk-kurz').tap(); q = pg.inner_text('.gk-quellen'); pg.locator('.gk-kurz').tap()
    ck('… and a tap opens them', 'GDI-Th' in q and 'Flurstücke' in q and pg.evaluate("document.querySelector('.gk-quellen').offsetHeight") <= 30, q)
    pg.get_by_role('button', name='Selbst zeichnen').tap(); punkte = lambda: len(stand(pg)['P'])
    # (the second corner lies beneath the switch and beside the plus and minus: nothing to be seen there, so the map takes it)
    ECKEN = [(60, 130), (290, 135), (300, 290), (70, 280)]; wo = pg.evaluate("PLANER.karte.vomBild([60, 130 - PLANER.karte.el.getBoundingClientRect().top])"); n = []
    for e in ECKEN: pg.touchscreen.tap(*e); pg.wait_for_timeout(150); n.append(punkte())
    ck('every corner a finger sets is there, close to the buttons, too', n == [1, 2, 3, 4], n)
    d = px(pg, *wo); ck('… and stays under the finger, although the panel beneath grows', abs(d[0] - 60) < 1.5 and abs(d[1] - 130) < 1.5, d)
    pg.touchscreen.tap(74, 144); pg.wait_for_timeout(200); s = stand(pg); ck('a tap beside the first corner closes the border', s['zu'] and len(s['P']) == 4, json.dumps([s['zu'], len(s['P'])])); bild(pg, '13-handy')
    ck('the words are for fingers', 'antippst' in sagt(pg) and 'lick' not in sagt(pg) and 'Enter' not in sagt(pg), sagt(pg)[:300])
    wisch(pg, (175, 132), (175, 100)); ck('the plus of a side is there without a mouse over it and gives a new corner', punkte() == 5, punkte())
    pg.touchscreen.tap(300, 290); pg.wait_for_timeout(150); w = pg.evaluate("[...document.querySelectorAll('.werkzeug button')].filter(k => k.offsetWidth).map(k => [k.textContent, Math.round(k.getBoundingClientRect().top)])")
    ck('a corner that is tapped can be deleted, the buttons stay one row', 'Punkt löschen' in [t for t, _ in w] and len({y for _, y in w}) == 1, json.dumps(w, ensure_ascii=False))
    pg.get_by_role('button', name='Punkt löschen').tap(); ck('… and is gone', punkte() == 4, punkte())
    pg.get_by_role('button', name='Das ist mein Grundstück').tap(); pg.wait_for_function('PLANER.S.schritt === 3', timeout=20000); pg.locator('.gp-fu-dazu .gp-fu-wz button').first.wait_for(timeout=60000); ruhe(pg, 30000); bild(pg, '14-handy-funde')
    w = pg.evaluate("[...document.querySelectorAll('.gp-fu-dazu .gp-fu-wz button, .gp-fu-weiter')].map(k => k.getBoundingClientRect()).map(r => [r.left, r.right, r.bottom].map(Math.round))")
    ck('step 3: the seven tools and the way into the garden are in sight at once', len(w) == 8 and all(l >= 0 and re <= 390 and u <= 780 for l, re, u in w) and pg.evaluate('document.documentElement.scrollWidth') <= 390, json.dumps(w))
    ctx.close()
    # the page that asks every service once
    ctx, pg, G = seite(b)
    pg.goto(f'http://localhost:{port}/planer/probe/karte.html', wait_until='load'); pg.wait_for_function('window.PROBE_FERTIG', timeout=60000); bild(pg, '11-dienste')
    e = pg.evaluate('PROBE_ERGEBNIS.text'); ck('the page that asks the states has a line for each', e.count('\n') == 17 and 'FEHLT' not in e, e[:300])
    ctx.close()
    ctx, pg, G = seite(b, aus=('luftbild-anders',))
    pg.goto(f'http://localhost:{port}/planer/probe/karte.html?nur=TH&ohnesuche', wait_until='load'); pg.wait_for_function('window.PROBE_FERTIG', timeout=60000)
    e = pg.evaluate('PROBE_ERGEBNIS.text'); ck('… and says of a service without a picture what every way of asking it brought', 'kachel 512 px' in e and 'anders dop20_neu EPSG:4326 image/png' in e and 'image/jpeg: kein Bild (text/xml): Diese Ebene gibt es nicht' in e and 'Beschreibung: 200' in e, e)
    ctx.close()
    ck.errors(errs); ck.done()
