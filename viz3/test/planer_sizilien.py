# the planner in Sicily (docs/planer/karte.md, „Sizilien“). karte: from the search to what was found; garten: the garden in 3D, straw in June, green in January, the sea beyond it (needs the website's
# files in viz3/dist). Every service is made up: an invented hamlet on a hillside chosen by its round numbers.
# netz, only when asked for: a sample garden in the public park of Cefalù, with the real photo, the real hills and the real sea. Nothing there depends on whether they answer: it is for its pictures.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_sizilien
import sys, os, json, math, base64, struct, datetime, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
port = sys.argv[1]; nur = [a for s in sys.argv[2:] for a in s.split(',') if a] or ['karte', 'garten']
OUT = lib.out('planer_sizilien'); ck = lib.Checks('planer_sizilien'); errs = []
URL = f'http://localhost:{port}/planer/neu.html'
LAT, LON = 37.99, 13.99
NEU, ALT, AMT = 'geoportale.agea.gov.it', 'ortofoto_2013_25cm_sicilia', 'map.sitr.regione.sicilia.it'
MX, MY = 111320 * math.cos(math.radians(LAT)), 110990
grad = lambda x, y: (LON + x / MX, LAT + y / MY)
HANG = lambda x, y: 420 - .12 * y
ORT = {'place_id': 1, 'osm_type': 'node', 'lat': str(LAT), 'lon': str(LON), 'category': 'place', 'type': 'hamlet', 'place_rank': 20, 'addresstype': 'hamlet', 'name': 'Borgo Esempio', 'display_name': 'Borgo Esempio, Sizilien, Italien',
    'address': {'hamlet': 'Borgo Esempio', 'state': 'Sizilien', 'ISO3166-2-lvl4': 'IT-82', 'country': 'Italien', 'country_code': 'it'}, 'boundingbox': [str(LAT - .002), str(LAT + .002), str(LON - .002), str(LON + .002)]}

def kachel(z, x, y):
    g = 2 * M.HALB / 2 ** z
    return x * g - M.HALB, M.HALB - (y + 1) * g, (x + 1) * g - M.HALB, M.HALB - y * g
def flurstuecke():
    """5 × 5 parcels of 30 × 40 m, the place in the middle of one; as the land register writes them"""
    def ring(i, j): return [grad(30 * i + dx, 40 * j + dy) for dx, dy in ((-15, -20), (-15, 20), (15, 20), (15, -20), (-15, -20))]
    return {'type': 'FeatureCollection', 'features': [{'type': 'Feature', 'id': n, 'geometry': {'type': 'Polygon', 'coordinates': [ring(i, j)]},
        'properties': {'COMUNE': 'X999', 'SEZIONE': '_', 'FOGLIO': '900', 'ALLEGATO': '0', 'SVILUPPO': '0', 'NUMERO': str(900 + n), 'COMUNE_T': 'Borgo Esempio'}} for n, (i, j) in enumerate((i, j) for i in range(-2, 3) for j in range(-2, 3))]}
def ring33(x, y, b, h, z=None): return [[*M.utm(*grad(*p), 33), *([z] if z else [])] for p in ((x, y), (x, y + h), (x + b, y + h), (x + b, y), (x, y))]
HAUS = (-6, -4, 11, 8)
GEBAEUDE = {'features': [{'attributes': {'OBJECTID': i}, 'geometry': {'rings': [ring33(*h)]}} for i, h in enumerate((HAUS, (40, 30, 12, 9)))]}
KARTE = {'results': [{'layerId': 35, 'attributes': {'CODICE': 'B001'}, 'geometry': {'rings': [ring33(*HAUS, z=426.2)]}}]}
def tiff(w, s, o, n, b, h):
    """32-bit metres, not packed: the slope of the hillside"""
    d = b''.join(struct.pack(f'<{b}f', *[420 - .12 * ((n - (n - s) * (j + .5) / h) - M.R * math.log(math.tan(math.pi / 4 + math.radians(LAT) / 2))) * math.cos(math.radians(LAT))] * b) for j in range(h))
    T = [(256, 4, b), (257, 4, h), (258, 3, 32), (259, 3, 1), (262, 3, 1), (273, 4, 8), (277, 3, 1), (278, 4, h), (279, 4, len(d)), (339, 3, 3)]
    return b'II*\0' + struct.pack('<I', 8 + len(d)) + d + struct.pack('<H', len(T)) + b''.join(struct.pack('<HHI', t, a, 1) + (struct.pack('<HH', v, 0) if a == 3 else struct.pack('<I', v)) for t, a, v in T) + b'\0\0\0\0'

def seite(b, aus=(), **kw):
    ctx = b.new_context(**{'viewport': {'width': 1280, 'height': 720}, 'bypass_csp': True, **kw}); G = M.route(ctx, ()); S = []
    def gib(r, body, art='application/json'): r.fulfill(status=200, body=body, content_type=art, headers={'Access-Control-Allow-Origin': '*'})
    def sizilien(r):
        u = r.request.url; S.append(u); q = {k: v[0] for k, v in urllib.parse.parse_qs(u.partition('?')[2]).items()}
        if any(a in u for a in aus): return r.fulfill(status=503, body='', headers={'Access-Control-Allow-Origin': '*'})
        if NEU in u: z, y, x = (int(v) for v in u.split('/')[-3:]); return gib(r, M.foto(*kachel(z, x, y), 256, 256, (150, 152, 96)), 'image/png')
        if ALT in u: return gib(r, M.foto(*map(float, q['bbox'].split(',')), *map(int, q['size'].split(',')), (84, 112, 104)), 'image/png')
        if 'mdt_2013' in u: return gib(r, tiff(*map(float, q['bbox'].split(',')), *map(int, q['size'].split(','))), 'image/tiff')
        if '/MapServer/4/query' in u: return gib(r, json.dumps(flurstuecke()))
        if '/MapServer/7/query' in u: return gib(r, json.dumps(GEBAEUDE))
        if '/identify' in u: return gib(r, json.dumps(KARTE))
        r.fulfill(status=404, body='', headers={'Access-Control-Allow-Origin': '*'})
    def suche(r):
        S.append(r.request.url); gib(r, json.dumps(ORT if '/reverse' in r.request.url else [ORT]))
    for h in (NEU, AMT): ctx.route(f'https://{h}/**', sizilien)
    ctx.route('https://nominatim.openstreetmap.org/**', suche)
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300])); return ctx, pg, G, S
def ruhe(pg, ms=20000): pg.wait_for_function('PLANER.karte.fertig() && !PLANER.sammler.laedt() && !PLANER.namen.laedt()', timeout=ms); pg.wait_for_timeout(300)
def bild(pg, name): pg.screenshot(path=os.path.join(OUT, name + '.png'))
quellen = lambda pg: pg.evaluate("document.querySelector('.gk-lang').textContent")
# the colour of a piece of the photo (out of a picture of the page: the map's own canvas holds pictures of services that let nobody read them)
def farbe(pg):
    r = pg.evaluate('(r => [r.x, r.y, r.width, r.height])(PLANER.karte.el.getBoundingClientRect())'); p = pg.screenshot(clip={'x': r[0] + r[2] * .3, 'y': r[1] + r[3] * .7, 'width': 24, 'height': 24})
    return pg.evaluate("""async b => { const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode(); const g = new OffscreenCanvas(1, 1).getContext('2d'); g.drawImage(i, 0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); }""", base64.b64encode(p).decode())

# ---------------- the garden in 3D ----------------
PARK = (38.03543, 14.02172)  # the public park of Cefalù
KLIMA = {'zone': '10b', 'tmin': 3.3, 'frostfrei': ['01-02', '12-31'], 'regen': [61, 65, 64, 55, 43, 18, 5, 20, 58, 80, 64, 62], 'sonne': [4.1, 4.7, 5.8, 6.9, 7.9, 8.2, 8.6, 8, 6.8, 5.7, 4.1, 3.8], 'spaet': '01-02', 'geschaetzt': False}
def stelle(z, lat, lon): r = math.radians(lat); return (lon + 180) / 360 * 2 ** z, (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * 2 ** z
def hoehen(z, x, y):
    """sixty metres at the place, down to the sea 900 m north of it, a mountain of 600 m ten kilometres south"""
    m = 40075016.7 * math.cos(math.radians(LAT)) / 2 ** z; v = stelle(z, LAT, LON)[1]; Z = []
    for j in range(512): n = (v - y - (j + .5) / 512) * m; h = max(0, min(600, 60 - n * (.0667 if n > 0 else .054))) + 32768; Z.append(bytes([int(h) >> 8, int(h) & 255, int(h % 1 * 256)]) * 512)
    return M.png(512, 512, Z)
def weltkachel(z, x, y):
    """the world map's tile: the sea, a wood, vines, a town nobody has marked as one, a road, a river that is dry in summer"""
    u, v = stelle(z, LAT, LON); m = 40075016.7 * math.cos(math.radians(LAT)) / 2 ** z
    def P(L): return [(round((u + e / m - x) * 4096), round((v - n / m - y) * 4096)) for e, n in L]
    def eck(a, b, c, d): return P([(a, c), (a, d), (b, d), (b, c)])
    H = [(3, eck(250 + 22 * i, 262 + 22 * i, -120 + 24 * j, -108 + 24 * j), {'render_height': '8'}) for i in range(14) for j in range(10)] if z > 12 else []
    return (M.ebene('water', [(3, eck(-20000, 20000, 900, 20000), {'class': 'ocean'}), (3, eck(-420, -400, -9000, 900), {'class': 'river', 'intermittent': '1'})])
        + M.ebene('landcover', [(3, eck(-900, -450, -700, 300), {'class': 'wood', 'subclass': 'wood'}), (3, eck(-380, -150, -500, -160), {'class': 'farmland', 'subclass': 'vineyard'})])
        + M.ebene('transportation', [(2, P([(-9000, 600), (9000, 600)]), {'class': 'primary'})]) + (M.ebene('building', H) if H else b''))
def im_garten(b, ort, echt=False):
    """the sample garden on level ground, carried to Sicily"""
    P = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../planer/beispiele/eben.json'))); P['ort'] = {'lat': ort[0], 'lon': ort[1], 'land': 'IT', 'hoehe': 60 if not echt else 20, 'zeitzone': 'Europe/Rome'}
    P['klima'] = KLIMA; P['quellen'] = [{'was': 'Test', 'von': 'Test', 'lizenz': '', 'stand': '', 'link': ''}]
    ctx = b.new_context(viewport={'width': 1280, 'height': 720}, bypass_csp=True); G = []
    def dienst(r):
        u = r.request.url; h = urllib.parse.urlparse(u).hostname
        if h in ('localhost', '127.0.0.1') or not u.startswith('http'): return r.fallback()
        G.append(h); C = {'Access-Control-Allow-Origin': '*'}
        if echt: return r.continue_() if h in (NEU, AMT, 'tiles.openfreemap.org', 'tiles.mapterhorn.com') else r.abort()
        zahl = lambda: (int(q) for q in u.split('?')[0].rsplit('.', 1)[0].split('/')[-3:])
        if 'mapterhorn' in h: return r.fulfill(status=200, body=hoehen(*zahl()), content_type='image/png', headers=C)
        if u.endswith('/planet'): return r.fulfill(status=200, body=json.dumps({'tiles': ['https://tiles.openfreemap.org/planet/heute/{z}/{x}/{y}.pbf']}), content_type='application/json', headers=C)
        if 'openfreemap' in h: return r.fulfill(status=200, body=weltkachel(*zahl()), content_type='application/x-protobuf', headers=C)
        r.abort()
    ctx.route('**/*', dienst); ctx.route('**/planer/beispiele/sizilien.json', lambda r: r.fulfill(status=200, body=json.dumps(P), content_type='application/json'))
    # (the test server's strict policy would hold for the worker as well; the published page has none)
    ctx.route('**/planer/lazy/ferne-*.js', lambda r: r.fulfill(path=os.path.join(os.path.dirname(os.path.abspath(__file__)), '../dist/planer/lazy', r.request.url.split('/')[-1]), content_type='text/javascript'))
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300]))
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=sizilien&gg&novoegel'); pg.wait_for_function("window.PAV_LOADED && window.GBAU && GBAU.on && window.FERNE && (FERNE.ready || FERNE.stand().err)", timeout=180000)
    pg.evaluate('FERNEKOERPER.fertig'); return ctx, pg, G
def blick(pg, name, w): pg.evaluate("w => { GAME.view(w[0], w[1], KERN.ground(w[0], w[1]) + w[2], w[3], w[4], 62); }", w); lib.shot(pg, OUT, name)
# the meadow beside the property from straight above: its mean colour
WIESE = """() => { GAME.view(60, -70, KERN.terrain(60, -70) + 45, 0, -89.9, 50); GAME.shot(); const c = document.querySelector('#stage canvas'), g = new OffscreenCanvas(1, 1).getContext('2d'); g.drawImage(c, c.width * .3, c.height * .3, c.width * .4, c.height * .4, 0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); }"""
def tag(pg, monat, t):
    pg.evaluate("([m, d]) => { const J = new Date((DN.e0 + Math.floor(CLOCK.t / 1440)) * 864e5).getUTCFullYear(); GGSONNE.stelle(Date.UTC(J, m - 1, d) / 864e5, 15); }", [monat, t])
    d = (datetime.date(2027, monat, t) - datetime.date(2026, 12, 31)).days; pg.wait_for_function(f'Math.abs(FERNE.S.tag - {d}) < 2 && Math.abs(BODENJAHR.jetzt().doy - {d}) < 2', timeout=60000); return pg.evaluate('BODENJAHR.jetzt()')

with lib.browser() as b:
    if 'karte' in nur:
        ctx, pg, G, S = seite(b)
        pg.goto(URL, wait_until='load'); pg.fill('.suche input', 'Borgo Esempio, Sizilien'); pg.keyboard.press('Enter')
        pg.wait_for_function("document.querySelector('.suche .meldung').innerText.length > 5", timeout=20000); ruhe(pg)
        pg.evaluate(f'PLANER.karte.zeige({LON}, {LAT}, 19, {{ sofort: true }})'); ruhe(pg); bild(pg, '1-neu'); G.clear()   # (the map began with a look at Germany)
        t = pg.inner_text('.suche .meldung'); ck('the search finds a hamlet in Sicily and says how old the photo is', '2022' in t and 'fehlt darauf' in t, t)
        ck('the newest photo first, its owner on the map', '© AGEA, Ortofoto 2022' in quellen(pg) and '2012/2013' not in quellen(pg) and not [u for u in S if ALT in u], quellen(pg))
        K = [int(u.split('/')[-3]) for u in S if NEU in u]; ck('… in its own tiles, none finer than there are', K and max(K) == 18, sorted(set(K)))
        f = farbe(pg); W = pg.locator('.gk-seg button', has_text='schärfer'); ck('a switch with both years', W.is_visible() and W.inner_text() == '2013, schärfer' and pg.get_by_role('button', name='Das neueste Luftbild').get_attribute('aria-pressed') == 'true')
        W.click(); ruhe(pg); bild(pg, '2-alt'); g = farbe(pg)
        ck('… shows the older one, and the map names that', '2012/2013 Regione Siciliana' in quellen(pg) and 'AGEA' not in quellen(pg) and W.get_attribute('aria-pressed') == 'true' and max(abs(p - q) for p, q in zip(f, g)) > 30, [quellen(pg), f, g])
        pg.get_by_role('button', name='Das neueste Luftbild').click(); ruhe(pg); ck('… and back', 'AGEA' in quellen(pg) and max(abs(p - q) for p, q in zip(f, farbe(pg))) < 12)

        r = pg.evaluate('(r => [r.x + r.width / 2, r.y + r.height / 2])(PLANER.karte.el.getBoundingClientRect())'); pg.mouse.click(*r)
        pg.wait_for_function('PLANER.grenze.stand().zu', timeout=15000); ruhe(pg); s = pg.evaluate('PLANER.grenze.stand().flaeche'); t = ' '.join(pg.inner_text('#tafel').split()); bild(pg, '3-grenze')
        ck('one click takes the parcel of the land register', abs(s - 1200) < 8, s)
        ck('… and says that its line may be a few metres off', 'Auf Sizilien kann die amtliche Karte ein paar Meter danebenliegen' in t and 'Foglio 900' in t, t[-400:])
        pg.get_by_role('button', name='Das ist mein Grundstück').click()
        pg.wait_for_function('PLANER.teil && PLANER.teil.funde && !PLANER.teil.funde.zustand().sucht', timeout=90000); pg.wait_for_timeout(500); bild(pg, '4-gefunden')
        p = json.loads(pg.evaluate('JSON.stringify(PLANER.teil.paket())')); H = [d for d in p['bestand'] if d['typ'] == 'haus']
        ck('the house of the land register, its eaves as high as the map has them', len(H) == 1 and H[0]['quelle'] == 'catasto' and abs(H[0]['traufe'] - 6.2) < .5, json.dumps(H)[:300])
        ck('the packet: Italy, its clock, no German state', p['ort']['land'] == 'IT' and p['ort']['zeitzone'] == 'Europe/Rome' and not p['ort'].get('bundesland'), json.dumps(p['ort']))
        Q = {q['was']: q for q in p['quellen']}; ck('… and its sources with year and licence', Q['Luftbild']['stand'] == '2022' and 'AGEA' in Q['Luftbild']['von'] and Q['Luftbild']['lizenz'] == 'CC BY 4.0' and any('Agenzia delle Entrate' in q['von'] for q in p['quellen']), json.dumps(list(Q), ensure_ascii=False))
        g = p.get('gelaende') or {}; ck('the ground falls to the north as its service says', bool(g) and abs((g['z'][g['nx'] // 2] - g['z'][(g['ny'] - 1) * g['nx'] + g['nx'] // 2]) / 100 / ((g['ny'] - 1) * g['schritt']) - .12) < .02, [g.get('nx'), g.get('ny'), g.get('schritt'), (g.get('z') or [None])[0], (g.get('z') or [None])[-1]])   # (whole cm, the first row in the south)
        F = sorted({urllib.parse.urlparse(u).hostname for a, u in G}); ck('no German office is asked', not [h for h in F if h.endswith('.de')], F)
        ck('nothing of the other garden touched', pg.evaluate('GP_WACHE.verstoesse.length') == 0); ctx.close()

        ctx, pg, G, S = seite(b, (NEU,)); pg.goto(f'{URL}#ort={LAT},{LON},18.6', wait_until='load'); ruhe(pg); pg.wait_for_timeout(600); ruhe(pg); bild(pg, '5-ausfall')
        ck('the newest does not answer: the older one steps in, and no word about it', '2012/2013 Regione Siciliana' in quellen(pg) and not pg.locator('.gk-hinweis').is_visible(), quellen(pg)); ctx.close()

        ctx, pg, G, S = seite(b, viewport={'width': 390, 'height': 780}, is_mobile=True, has_touch=True, device_scale_factor=2); pg.goto(f'{URL}#ort={LAT},{LON},18.6', wait_until='load'); ruhe(pg); bild(pg, '6-handy')
        E = pg.evaluate("[...document.querySelectorAll('.gk-seg')].filter(e => !e.hidden).map(e => { const r = e.getBoundingClientRect(), k = PLANER.karte.el.getBoundingClientRect(); return [r.left - k.left, r.top - k.top, k.right - r.right, k.bottom - r.bottom].map(Math.round); })")
        ck('on a phone all its switches stand on the map, none beside it', len(E) >= 3 and all(min(e) >= 0 for e in E), E); ctx.close()
    if 'garten' in nur:
        ctx, pg, G = im_garten(b, (LAT, LON)); f = pg.evaluate('({ ...FERNE.stand(), q: FERNE.quellen.map(q => q.von), see: FERNE.hoehe(0, 4000) - FERNE.hoehe(0, 0), berg: FERNE.hoehe(0, -9000) - FERNE.hoehe(0, 0) })')
        ck('the far land stands, out of the map of the world', f['art'] == 'echt' and not f['err'] and any('OpenStreetMap' in q for q in f['q']), json.dumps(f)[:400])
        ck('… with the sea sixty metres below and the mountain behind', abs(f['see'] + 60) < 5 and f['berg'] > 350, [round(f['see'], 1), round(f['berg'], 1)])
        ck('no German office is asked for it', not [h for h in G if h.endswith('.de')], sorted(set(G)))
        k = pg.evaluate('FERNEKOERPER.stand()'); ck('a town of houses beyond the garden', 60 <= k['haeuser'] <= 140 and not k['err'], json.dumps(k)[:200])
        a = tag(pg, 7, 1); juli = pg.evaluate(WIESE); blick(pg, 'garten-juli', [0, -30, 22, 0, -9]); blick(pg, 'garten-juli-zu-fuss', [-6, -16, 1.65, 30, -4]); ck('in July the meadow is straw', a['k'] > .7 and juli[0] > juli[1], [a, juli])
        c = tag(pg, 1, 15); januar = pg.evaluate(WIESE); blick(pg, 'garten-januar', [0, -30, 22, 0, -9]); ck('in January it is green', c['k'] == 0 and januar[1] > januar[0] + 4, [c, januar]); ctx.close()
    if 'netz' in nur:
        ctx, pg, G = im_garten(b, PARK, True); pg.evaluate('LUFTBODEN.hole()'); print('     ', json.dumps(pg.evaluate('({ ferne: FERNE.stand(), foto: LUFTBODEN.zustand(), quellen: FERNE.quellen.map(q => q.von) })'))[:900], flush=True)
        ck('a garden opens in the park of Cefalù', pg.evaluate('FERNE.ready')); print('     ', {h: G.count(h) for h in sorted(set(G))}, flush=True)
        for n, w in {'nord': [0, -25, 24, 0, -8], 'ost': [-25, 0, 24, 90, -4], 'sued': [0, 30, 24, 180, -4], 'west': [25, 0, 24, 270, -6], 'zu-fuss': [-6, -16, 1.65, 30, -4], 'oben': [0, -75, 75, 0, -42]}.items(): blick(pg, 'netz-' + n, w)
        ctx.close()
    ck.errors(errs); ck.done()
