# the general garden planner, step 1 (docs/planer/karte.md, „Wo zwei Länder aneinanderstoßen“): whose photo lies on the map. Four states photograph their own ground in one colour each, made
# up here; the rest of the services is planer_karte_muster.py.       bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_karte_grenze
import sys, os, io, math, collections, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib, planer_karte_muster as M
port = sys.argv[1]
OUT = lib.out('planer_karte_grenze'); ck = lib.Checks('planer_karte_grenze'); errs = []
URL = f'http://localhost:{port}/planer/neu.html'
LAND = {'gdi.berlin.de': 'BE', 'isk.geobasis-bb.de': 'BB', 'www.geoproxy.geoportal-th.de': 'TH', 'geoservices.bayern.de': 'BY'}
FARBE = {'BE': (88, 132, 80), 'BB': (132, 100, 70), 'TH': (70, 110, 140), 'BY': (150, 80, 110)}
LINIE = M.R * math.radians(11.882)   # Thuringia lies west of it, Bavaria east
def foto(land, w, o, b, h, png):
    """the state's own ground in its colour; the other's stays empty: a PNG shows what lies below there, a JPEG is white. Brandenburg's has Berlin in it. Both end at the border to the
    pixel, and one pixel belongs to nobody (as on the Rhine between Baden and the Palatinate)"""
    z = bytearray()
    for i in range(b):
        x = w + (o - w) * (i + .5) / b; da = land in ('BE', 'BB') or (x < LINIE if land == 'TH' else x >= LINIE + (o - w) / b)
        z += bytes((*FARBE[land], 255) if da else (255, 255, 255, 0 if png else 255))
    return M.pnga(b, h, bytearray(bytes(z) * h))
def seite(b, ort, aus=()):
    ctx = b.new_context(viewport={'width': 1280, 'height': 631}, bypass_csp=True); M.route(ctx, ('namen', 'flur')); G = []; fertig = {}
    def antwort(r):
        p = urllib.parse.urlparse(r.request.url); q = {k.upper(): v[0] for k, v in urllib.parse.parse_qs(p.query).items()}; land = LAND.get(p.hostname)
        if not land or q.get('REQUEST') != 'GetMap' or 'parzellar' in p.path: return r.fallback()
        G.append((land, q['FORMAT'].split('/')[1], q['BBOX']))
        if land in aus: return r.fulfill(status=200, body='<ServiceExceptionReport/>', content_type='text/xml', headers={'Access-Control-Allow-Origin': '*'})
        w, _, o, _ = map(float, q['BBOX'].split(',')); k = (land, round(w), round(o), q['FORMAT'])
        if k not in fertig: fertig[k] = foto(land, w, o, int(q['WIDTH']), int(q['HEIGHT']), 'png' in q['FORMAT'])
        r.fulfill(status=200, body=fertig[k], content_type='image/png', headers={'Access-Control-Allow-Origin': '*'})
    ctx.route('**/*', antwort); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append('PAGEERR ' + str(e)))
    pg.goto(f'{URL}#ort={ort}', wait_until='domcontentloaded'); pg.wait_for_function('window.PLANER && PLANER.karte.fertig()', timeout=30000); pg.wait_for_timeout(700)
    return ctx, pg, G
def farben(pg, name):
    """what the middle of the map shows, without its buttons: colour → share"""
    from PIL import Image
    d = pg.screenshot(path=os.path.join(OUT, name + '.png')); B = Image.open(io.BytesIO(d)).convert('RGB').crop((420, 110, 1120, 520)); n = B.width * B.height
    nah = lambda c, f: max(abs(a - b) for a, b in zip(c, f)) < 10
    Z = collections.Counter()
    for m, c in B.getcolors(n): Z[next((k for k, f in {**FARBE, 'white': (255, 255, 255), 'map': (236, 233, 222), 'line': (205, 200, 186)}.items() if nah(c, f)), 'other')] += m
    return {k: round(v / n, 3) for k, v in Z.items()}
quellen = lambda pg: pg.evaluate("document.querySelector('.gk-lang').textContent")

with lib.browser() as b:
    # the middle of Berlin: it lay in the outline of Brandenburg, too, and every tile came twice, each as large as eight
    ctx, pg, G = seite(b, '52.5186,13.3995,18'); F = farben(pg, '1-berlin')
    ck('in Berlin every tile is asked for once, of Berlin, as JPEG', len(G) >= 6 and {g[:2] for g in G} == {('BE', 'jpeg')} and len(set(G)) == len(G), collections.Counter(g[:2] for g in G))
    ck('… and covers the map', F.get('BE', 0) > .99, F); ck('… and only Berlin is named for it', 'Geoportal Berlin / DOP' in quellen(pg) and 'LGB' not in quellen(pg), quellen(pg)); ctx.close()
    ctx, pg, G = seite(b, '52.5186,13.3995,18', aus=('BE',)); pg.wait_for_function("document.querySelector('.gk-lang').textContent.includes('LGB')", timeout=8000); F = farben(pg, '2-berlin-aus')
    ck('Berlin does not answer: the photo of Brandenburg has Berlin in it', F.get('BB', 0) > .99 and {g[1] for g in G if g[0] == 'BB'} == {'jpeg'}, [F, collections.Counter(g[:2] for g in G)])
    ck('… it is named, and nobody is told that there is no photo', 'DOP 2026' not in quellen(pg) and pg.locator('.gk-hinweis').is_hidden(), [quellen(pg), pg.inner_text('.gk-hinweis')]); ctx.close()
    # a village through which the border of two states runs
    ctx, pg, G = seite(b, '50.4153,11.882,18'); F = farben(pg, '3-grenze'); K = collections.Counter(g[2] for g in G)
    ck('on the border both are asked, one as JPEG, one as PNG', set(K.values()) == {2} and all({'jpeg', 'png'} == {g[1] for g in G if g[2] == k} for k in K), collections.Counter(g[:2] for g in G))
    ck('… together they cover the map, without a white line between them', F.get('TH', 0) > .3 and F.get('BY', 0) > .3 and F['TH'] + F['BY'] > .99 and not F.get('white'), F)
    ck('… and both are named', all(w in quellen(pg) for w in ('GDI-Th', 'Bayerische Vermessungsverwaltung')), quellen(pg)); ctx.close()
    ctx, pg, G = seite(b, '50.4153,11.882,18', aus=('BY',)); pg.wait_for_timeout(800); F = farben(pg, '4-grenze-aus')
    ck('one of them does not answer: the map shows there, nothing is white', not F.get('white') and F.get('map', 0) + F.get('line', 0) > .3 and not F.get('BY'), F); ctx.close()
ck.errors(errs); ck.done()
