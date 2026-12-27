# the land beyond the near ground (src/grund/ferne/, docs/planer/ferne.md) in the 3D garden: out of made-up services for a place that is real for the planner, kept in the browser, dressed for the
# season; without the services; invented for the examples.
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_ferne:echt       (needs the website's files in viz3/dist)
import sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
port = sys.argv[1]; nur = sys.argv[2:] or ['echt', 'ohne', 'beispiel']
OUT = lib.out('planer_ferne'); ck = lib.Checks('planer_ferne'); errs = []
LAT, LON = 52.5145, 13.3501  # (a public park)
def kachel(z, lat, lon): r = math.radians(lat); return (lon + 180) / 360 * 2 ** z, (1 - math.log(math.tan(r) + 1 / math.cos(r)) / math.pi) / 2 * 2 ** z
def meter(z): return 40075016.7 * math.cos(math.radians(LAT)) / 2 ** z  # a tile's edge
def hoehen(z, x, y):
    # a ridge of 120 m three kilometres west, the same all the way north and south
    u0, m, q, Z = kachel(z, LAT, LON)[0], meter(z), 2 ** (19 - z) / 256, b''
    for i in range(512):
        e = (x + (i + .5) / 512 - u0) * m; h = round((40 + 120 * math.exp(-((e + 3000) / 900) ** 2)) / q) * q + 32768; Z += bytes([int(h) >> 8, int(h) & 255, int(h % 1 * 256)])
    return M.png(512, 512, [Z] * 512)
def karte(z, x, y):
    u0, v0, m = *kachel(z, LAT, LON), meter(z)
    def P(L): return [(round((u0 + e / m - x) * 4096), round((v0 - n / m - y) * 4096)) for e, n in L]
    def eck(a, b, c, d): return P([(a, c), (a, d), (b, d), (b, c)])
    W = [(3, eck(-900, -300, -400, 400), {'klasse': 'Laubholz'}), (3, eck(-5000, -4000, -3000, 3000), {'klasse': 'Wald'})]
    S = [(3, eck(200, 600, -300, 300), {'klasse': 'Wohnbaufläche'})]
    H = [(3, eck(220 + 40 * i, 230 + 40 * i, -280 + 45 * j, -267 + 45 * j), {'klasse': 'Wohngebäude', 'hoehe': '9'}) for i in range(9) for j in range(12)] if z > 11 else []
    return M.ebene('Vegetationsflaeche', W) + M.ebene('Siedlungsflaeche', S) + (M.ebene('Gebaeudeflaeche', H) if H else b'') + M.ebene('Hintergrund', [(3, [(0, 0), (4096, 0), (4096, 4096), (0, 4096)], {'land': 'BE'})])
def seite(b, tot=False):
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True); G = []
    def dienst(r):
        G.append(r.request.url); z, x, y = (int(q) for q in r.request.url.split('?')[0].rsplit('.', 1)[0].split('/')[-3:])
        if tot: return r.abort()
        r.fulfill(status=200, body=(hoehen if 'mapterhorn' in r.request.url else karte)(z, x, y), content_type='image/png' if 'mapterhorn' in r.request.url else 'application/x-protobuf', headers={'access-control-allow-origin': '*'})
    P = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../planer/beispiele/eben.json'))); P['ort'].update(lat=LAT, lon=LON, hoehe=35, bundesland='BE'); P['quellen'] = [{'was': 'Test', 'von': 'Test', 'lizenz': '', 'stand': '', 'link': ''}]
    ctx.route('**/planer/beispiele/fern.json', lambda r: r.fulfill(status=200, body=json.dumps(P), content_type='application/json'))
    for s in ('tiles.mapterhorn.com', 'sgx.geodatenzentrum.de'): ctx.route(f'https://{s}/**', dienst)
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300])); return ctx, pg, G
def garten(pg, name):
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel={name}&gg'); pg.wait_for_function('window.PAV_LOADED && window.FERNE && (FERNE.ready || FERNE.stand().err)', timeout=120000)
    pg.evaluate('FERNEKOERPER.fertig'); return pg.evaluate('({ f: FERNE.stand(), k: FERNEKOERPER.stand(), q: FERNE.quellen.length })')
def bild(pg, name, w): pg.evaluate("w => { GAME.view(w[0], w[1], KERN.ground(w[0], w[1]) + w[2], w[3], w[4], 60); }", w); lib.shot(pg, OUT, name)
with lib.browser() as b:
    if 'echt' in nur:
        ctx, pg, G = seite(b); s = garten(pg, 'fern'); n = len(G); bild(pg, 'echt', [0, 0, 40, 270, -8])
        ck('the land of a real place stands, out of both services', s['f']['art'] == 'echt' and not s['f']['err'] and not s['k']['err'] and s['q'] == 2, json.dumps(s))
        ck('a wood of trees, a village of houses', s['k']['baeume'] > 1500 and 90 <= s['k']['haeuser'] <= 108, s['k'])
        ck('no more than 30 draw calls for all of it', 0 < s['f']['aufrufe'] + s['k']['aufrufe'] <= 30, s)
        ck('fewer than 32 tiles', 8 < n < 32, n); h = pg.evaluate('[-3000, 0, 3000].map(x => FERNE.hoehe(x, 0))'); ck('the ridge stands where it is, as high as it is', abs(h[0] - h[1] - 120) < 4 and abs(h[2] - h[1]) < 3, h)
        e = pg.evaluate("Math.max(...Array.from({ length: 200 }, (_, i) => { const t = -119 + 238 * i / 199; return Math.max(...[[t, 120], [t, -120], [120, t], [-120, t]].map(([x, y]) => Math.abs(FERNE.hoehe(x, y) - KERN.terrain(x, y)))); }))"); ck('no step at the edge of the near ground', e < 0.02, e)
        a = pg.evaluate('FERNEKOERPER.A.key'); pg.evaluate('LAUBJAHR.setze(15)'); pg.wait_for_function('FERNE.S.tag === 15', timeout=30000); k = pg.evaluate('FERNEKOERPER.A.key'); ck('in January the woods are bare', 'kahl' in k and 'kahl' not in a, [a, k]); bild(pg, 'winter', [0, 0, 40, 270, -8])
        pg.evaluate("CLOCK.setRate('stop'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 22 * 60 + 30; 0"); pg.wait_for_function('FERNEKOERPER.stand().nacht > 0.5', timeout=30000); ck('in the evening there is light in the village', True)
        ck('nothing of the other garden in the store', pg.evaluate("Object.keys(localStorage).filter(k => !k.startsWith('gp-')).length") == 0 and pg.evaluate('GP_WACHE.verstoesse.length') == 0)
        s = garten(pg, 'fern'); ck('opened again it asks nobody: the land lies in the browser', len(G) == n and s['f']['art'] == 'echt' and s['k']['haeuser'] >= 90, [n, len(G), s['f']]); ctx.close()
    if 'ohne' in nur:
        ctx, pg, G = seite(b, tot=True); s = garten(pg, 'fern'); ck('no service answers: level land round the garden, no error', s['f']['art'] == 'leer' and s['f']['ready'] and not s['f']['err'] and not s['k']['err'] and s['q'] == 0, json.dumps(s)); ctx.close()
    if 'beispiel' in nur:
        ctx, pg, G = seite(b); s = garten(pg, 'hang'); bild(pg, 'hang', [-60, -60, 50, 30, -12])
        pg.evaluate("GBAU.view('3d'); 0"); pg.wait_for_timeout(1500); pg.evaluate('GAME.P.r = 400; 0'); pg.mouse.move(640, 250); pg.mouse.wheel(0, 900); pg.wait_for_timeout(900); r = pg.evaluate('GAME.P.r'); ck('the bird’s-eye view steps back until the village is in it', 300 < r <= 420, r)
        ck('an invented garden lies in an invented land', s['f']['art'] == 'erfunden' and not s['f']['err'] and not s['k']['err'] and s['q'] == 0 and s['k']['haeuser'] > 40 and s['k']['baeume'] > 1000, json.dumps(s)); ck('… and nobody is asked', not G, G); ctx.close()
ck.errors(errs); ck.done()
