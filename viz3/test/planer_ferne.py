# the land beyond the near ground (src/grund/ferne/, docs/planer/ferne.md) in the 3D garden: out of made-up services for a place that is real for the planner, kept in the browser, dressed for the
# season; without the services; invented for the examples.
#   bash viz3/planer/bauen.sh viz3/dist/planer && bash tools/browser_lock.sh python3 viz3/test/run.py --serve planer_ferne:echt       (needs the website's files in viz3/dist)
import sys, os, json, math, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
port = sys.argv[1]; nur = sys.argv[2:] or ['echt', 'arbeiter', 'ohne', 'beispiel', 'see']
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
def karte(z, x, y, see=False):
    u0, v0, m = *kachel(z, LAT, LON), meter(z)
    def P(L): return [(round((u0 + e / m - x) * 4096), round((v0 - n / m - y) * 4096)) for e, n in L]
    def eck(a, b, c, d): return P([(a, c), (a, d), (b, d), (b, c)])
    W = [(3, eck(-900, -300, -400, 400), {'klasse': 'Laubholz'}), (3, eck(-5000, -4000, -3000, 3000), {'klasse': 'Wald'})]
    S = [(3, eck(200, 600, -300, 300), {'klasse': 'Wohnbaufläche'})]
    H = [(3, eck(220 + 40 * i, 230 + 40 * i, -280 + 45 * j, -267 + 45 * j), {'klasse': 'Wohngebäude', 'hoehe': '9'}) for i in range(9) for j in range(12)] if z > 11 else []
    if see: W, S, H = W[:1], [], []; G = M.ebene('Gewaesserflaeche', [(3, eck(50, 1500, -1500, 1500), {'klasse': 'See'})])
    return (G if see else b'') + M.ebene('Vegetationsflaeche', W) + (M.ebene('Siedlungsflaeche', S) if S else b'') + (M.ebene('Gebaeudeflaeche', H) if H else b'') + M.ebene('Hintergrund', [(3, [(0, 0), (4096, 0), (4096, 4096), (0, 4096)], {'land': 'BE'})])
def foto(r):
    """the aerial photo of the state: squares in two reds (a picture of one colour counts as none)"""
    q = {k.upper(): v[0] for k, v in urllib.parse.parse_qs(r.request.url.split('?')[1]).items()}; w, h = int(q.get('WIDTH', 0)), int(q.get('HEIGHT', 0))
    r.fulfill(status=200, body=M.foto(0, 0, 240, 240, w, h, (190, 80, 70)), content_type='image/png', headers={'access-control-allow-origin': '*'}) if w else r.fulfill(status=503, body='', headers={'access-control-allow-origin': '*'})
def seite(b, tot=False, halt=None, see=False):
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True); G = []
    def dienst(r):
        G.append(r.request.url); z, x, y = (int(q) for q in r.request.url.split('?')[0].rsplit('.', 1)[0].split('/')[-3:])
        if tot: return r.abort()
        if halt is not None and not halt.get('los'): return halt['L'].append(r)
        antwort(r, z, x, y)
    def antwort(r, z, x, y): r.fulfill(status=200, body=hoehen(z, x, y) if 'mapterhorn' in r.request.url else karte(z, x, y, see), content_type='image/png' if 'mapterhorn' in r.request.url else 'application/x-protobuf', headers={'access-control-allow-origin': '*'})
    P = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../planer/beispiele/eben.json'))); P['ort'].update(lat=LAT, lon=LON, hoehe=35, bundesland='BE'); P['quellen'] = [{'was': 'Test', 'von': 'Test', 'lizenz': '', 'stand': '', 'link': ''}]
    if see:  # (a lake from 50 m east of the garden on, known to the packet as far as 195 m; its land lies a metre over the water, as heights measured over reeds do)
        P['umgebung'].update(radius=195, haeuser=[], baeume=[], wege=[], linien=[], wasser=[{'typ': 'wasser', 'art': 'see', 'quelle': 'osm', 'sicher': .9, 'umriss': [[50, y] for y in range(200, -201, -20)] + [[200, y] for y in range(-200, 201, 20)]}])
    ctx.route('**/planer/beispiele/fern.json', lambda r: r.fulfill(status=200, body=json.dumps(P), content_type='application/json'))
    if halt is not None: halt.update(L=[], frei=lambda: (halt.update(los=True), [antwort(r, *(int(q) for q in r.request.url.split('?')[0].rsplit('.', 1)[0].split('/')[-3:])) for r in halt['L']]))
    for s in ('tiles.mapterhorn.com', 'sgx.geodatenzentrum.de'): ctx.route(f'https://{s}/**', dienst)
    for s in ('gdi.berlin.de', 'isk.geobasis-bb.de'): ctx.route(f'https://{s}/**', (lambda r: r.abort()) if tot else foto)
    # (the test server's strict policy would hold for the worker as well; the published page has none)
    ctx.route('**/planer/lazy/ferne-*.js', lambda r: r.fulfill(path=os.path.join(os.path.dirname(os.path.abspath(__file__)), '../dist/planer/lazy', r.request.url.split('/')[-1]), content_type='text/javascript'))
    pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)[:300])); return ctx, pg, G
# the first picture of the far land has to wait a sixth of a second at the graphics, as it does where the picture before is still being drawn
BREMSE = """{ const a = WebGL2RenderingContext.prototype.texSubImage2D; let n = 0; WebGL2RenderingContext.prototype.texSubImage2D = function (...q) { const t = performance.now(), d = q[q.length - 1], r = a.apply(this, q);
  if (d instanceof Uint8Array && d.length >= 1e6 && d.length === q[4] * q[5] * 4 && n++ < 6) while (performance.now() - t < 160); return r; }; }"""
def garten(pg, name):
    pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel={name}&gg'); pg.wait_for_function('window.PAV_LOADED && window.FERNE && (FERNE.ready || FERNE.stand().err)', timeout=120000)
    pg.evaluate('FERNEKOERPER.fertig'); return pg.evaluate('({ f: FERNE.stand(), k: FERNEKOERPER.stand(), q: FERNE.quellen.length })')
def bild(pg, name, w): pg.evaluate("w => { GAME.view(w[0], w[1], KERN.ground(w[0], w[1]) + w[2], w[3], w[4], 60); }", w); lib.shot(pg, OUT, name)
# the colour of the ground round some places, seen from straight above, without the trees and houses of the far land
FARBEN = """([o, P]) => { for (const m of FERNEKOERPER.S.netze) m.visible = false; GAME.view(o[0], o[1], KERN.terrain(o[0], o[1]) + o[2], 0, -89.9, 60); GAME.shot(); const c = document.querySelector('#stage canvas'), g = Object.assign(document.createElement('canvas'), { width: c.width, height: c.height }).getContext('2d'); g.drawImage(c, 0, 0);
  for (const m of FERNEKOERPER.S.netze) m.visible = true; return P.map(([x, y]) => { const v = new THREE.Vector3(x, KERN.terrain(x, y), -y).project(GAME.cam), d = g.getImageData((v.x + 1) / 2 * c.width - 4, (1 - v.y) / 2 * c.height - 4, 8, 8).data, s = [0, 0, 0]; for (let i = 0; i < 256; i++) if (i % 4 < 3) s[i % 4] += d[i] / 64; return s.map(Math.round); }); }"""
ABDRUCK = "FERNE.S.netze.map(m => m.geometry.attributes.position.array.reduce((h, v) => (Math.imul(h, 31) + Math.round(v * 100)) | 0, 7)).concat(FERNE.S.baeume.n)"
weit = lambda a, b: max(abs(p - q) for p, q in zip(a, b))
def kante(pg):
    """how much the colour jumps over the last and the first metre at the near ground's edge: (half of the places less than, three quarters less than)"""
    d = []
    for e in ((1, 0), (-1, 0), (0, 1), (0, -1)):
        P = [(e[0] * r + e[1] * t, e[1] * r + e[0] * t) for t in range(-66, 67, 6) for r in (119, 121)]; F = pg.evaluate(FARBEN, [[e[0] * 120, e[1] * 120, 130], P]); d += [weit(F[i], F[i + 1]) for i in range(0, len(F), 2)]
    d.sort(); return d[len(d) // 2], d[len(d) * 3 // 4]
with lib.browser() as b:
    if 'echt' in nur:
        ctx, pg, G = seite(b); pg.add_init_script(BREMSE); s = garten(pg, 'fern'); n = len(G); bild(pg, 'echt', [0, 0, 40, 270, -8])
        ck('the land of a real place stands, out of both services', s['f']['art'] == 'echt' and not s['f']['err'] and not s['k']['err'] and s['q'] == 2, json.dumps(s))
        ck('a wood of trees, a village of houses', s['k']['baeume'] > 1500 and 90 <= s['k']['haeuser'] <= 108, s['k'])
        m = s['f']['ms']; ck('a worker makes it, in few seconds; the page works on it a few milliseconds at a time', s['f']['wo'] == 'arbeiter' and m['bild'] + m['baeume'] + m['netz'] + m['farben'] < 9000 and s['f']['stueck'] < 60, s['f'])
        ck('… and waiting for the graphics is not the page’s work', s['f']['hoch'] >= 150, s['f'])
        ck('no more than 30 draw calls for all of it', 0 < s['f']['aufrufe'] + s['k']['aufrufe'] <= 30, s)
        ck('fewer than 32 tiles', 8 < n < 32, n); h = pg.evaluate('[-3000, 0, 3000].map(x => FERNE.hoehe(x, 0))'); ck('the ridge stands where it is, as high as it is', abs(h[0] - h[1] - 120) < 4 and abs(h[2] - h[1]) < 3, h)
        e = pg.evaluate("Math.max(...Array.from({ length: 200 }, (_, i) => { const t = -119 + 238 * i / 199; return Math.max(...[[t, 120], [t, -120], [120, t], [-120, t]].map(([x, y]) => Math.abs(FERNE.hoehe(x, y) - KERN.terrain(x, y)))); }))"); ck('no step at the edge of the near ground', e < 0.02, e)
        pg.wait_for_function('LUFTBODEN.zustand().fertig', timeout=40000); P = [(x, y) for x in (-58, 58) for y in (-40, -20, 0, 20, 40)]; rot = lambda: sum(r > g + 25 for r, g, _ in pg.evaluate(FARBEN, [[0, 0, 80], P])); ck('the state’s aerial photo lies on the near ground', rot() >= 7, pg.evaluate(FARBEN, [[0, 0, 80], P])); k = kante(pg); ck('no line where the near ground ends', k[0] < 6 and k[1] < 12, k)
        a = pg.evaluate('FERNEKOERPER.A.key'); pg.evaluate('LAUBJAHR.setze(15)'); pg.wait_for_function('FERNE.S.tag === 15', timeout=30000); k = pg.evaluate('FERNEKOERPER.A.key'); ck('in January the woods are bare', 'kahl' in k and 'kahl' not in a, [a, k]); ck('… and the photo still lies there', rot() >= 7, pg.evaluate(FARBEN, [[0, 0, 80], P])); bild(pg, 'winter', [0, 0, 40, 270, -8])
        pg.evaluate("CLOCK.setRate('stop'); CLOCK.t = Math.floor(CLOCK.t / 1440) * 1440 + 22 * 60 + 30; 0"); pg.wait_for_function('FERNEKOERPER.stand().nacht > 0.5', timeout=30000); ck('in the evening there is light in the village', True); ok, g = lib.check_gl(pg); ck('no program with more than 16 textures', ok, g)
        ck('nothing of the other garden in the store', pg.evaluate("Object.keys(localStorage).filter(k => !k.startsWith('gp-')).length") == 0 and pg.evaluate('GP_WACHE.verstoesse.length') == 0)
        s = garten(pg, 'fern'); ck('opened again it asks nobody: the land lies in the browser', len(G) == n and s['f']['art'] == 'echt' and s['k']['haeuser'] >= 90, [n, len(G), s['f']]); ctx.close()
    if 'arbeiter' in nur:
        # the maps take their time: a green plain to the horizon until they are there; and a browser without workers gets the same land
        halt = {}; ctx, pg, G = seite(b, halt=halt); pg.goto(f'http://localhost:{port}/planer/garten.html?beispiel=fern&gg'); pg.wait_for_function("window.PAV_LOADED && window.FERNE && FERNE.S.stufe === 'vorab'", timeout=120000); f = pg.evaluate('FERNE.stand()'); halt['frei']() # (at once: after twice 15 s without an answer the garden does without the maps)
        ck('while the maps are on their way: a green plain to the horizon', not f['ready'] and not f['err'] and f['dreiecke'] > 100000, f); pg.wait_for_function('FERNE.ready', timeout=60000); ck('… then the land', pg.evaluate('FERNE.stand().stufe') == 'land' and pg.evaluate('FERNE.art') == 'echt'); a = pg.evaluate(ABDRUCK); ctx.close()
        ctx, pg, G = seite(b); s = garten(pg, 'fern&ohnearbeiter'); z = pg.evaluate(ABDRUCK); ck('without a worker the page makes the same land itself', s['f']['wo'] == 'seite' and s['f']['art'] == 'echt' and s['k']['haeuser'] >= 90 and a == z, [s['f'], a, z]); ctx.close()
    if 'ohne' in nur:
        ctx, pg, G = seite(b, tot=True); s = garten(pg, 'fern'); ck('no service answers: level land round the garden, no error', s['f']['art'] == 'leer' and s['f']['ready'] and not s['f']['err'] and not s['k']['err'] and s['q'] == 0, json.dumps(s)); k = kante(pg); ck('… and no line where the near ground ends', k[0] < 6 and k[1] < 12, k); ctx.close()
    if 'beispiel' in nur:
        ctx, pg, G = seite(b); s = garten(pg, 'hang'); bild(pg, 'hang', [-60, -60, 50, 30, -12])
        pg.evaluate("GBAU.view('3d'); 0"); pg.wait_for_timeout(1500); pg.evaluate('GAME.P.r = 400; 0'); pg.mouse.move(640, 250); pg.mouse.wheel(0, 900); pg.wait_for_timeout(900); r = pg.evaluate('GAME.P.r'); ck('the bird’s-eye view steps back until the village is in it', 300 < r <= 420, r)
        k = kante(pg); ck('no line where the near ground ends', k[0] < 6 and k[1] < 12, k); pg.evaluate("CLOCK.setRate('stop'); 0")
        P = [(x, y) for x in range(-12, 13, 4) for y in range(-12, 13, 4)]; v = pg.evaluate(FARBEN, [[0, 0, 40], P]); pg.evaluate('LUFTBODEN.an(false)'); n = pg.evaluate(FARBEN, [[0, 0, 40], P]); ck('the far land is not mixed into the ground of the garden', sorted(map(weit, v, n))[24] < 4, [v[:4], n[:4]])
        ck('an invented garden lies in an invented land', s['f']['art'] == 'erfunden' and not s['f']['err'] and not s['k']['err'] and s['q'] == 0 and s['k']['haeuser'] > 40 and s['k']['baeume'] > 1000, json.dumps(s)); ck('… and nobody is asked', not G, G); ctx.close()
    if 'see' in nur:
        # one lake, one colour: where the near ground ends (120 m) and where the packet ends (195 m) nothing is to be seen
        ctx, pg, G = seite(b, see=True); s = garten(pg, 'fern&novoegel'); ck('a lake that goes on beyond the packet: no error', s['f']['art'] == 'echt' and not s['f']['err'], s['f']); X = list(range(92, 232, 4)); Y = list(range(-72, 73, 6))
        # (clouds are mirrored in it: over many places side by side they even out, an edge along the net does not)
        F = pg.evaluate(FARBEN, [[162, 0, 170], [(x, y) for x in X for y in Y]]); S = [([sum(F[i * len(Y) + k][c] for k in range(len(Y))) / len(Y) for c in range(3)], x) for i, x in enumerate(X)]
        S = sorted((round(weit(p, q), 1), x) for (p, x), (q, _) in zip(S, S[1:]) if 108 <= x <= 124 or 188 <= x <= 204);  # (the near ground ends at 120, the packet at 195)
        ck('… it has one colour from the bank to the open water', S[-1][0] < 5, S[-5:]); w = pg.evaluate("[[118, 0], [122, 0], [150, 30], [190, 30]].map(p => FERNE.hoehe(...p))"); ck('… and one level', max(w) - min(w) < 0.6, w); bild(pg, 'see', [40, 0, 2, 90, -3]); bild(pg, 'see_oben', [158, 0, 150, 0, -89.9]); ctx.close()
ck.errors(errs); ck.done()
