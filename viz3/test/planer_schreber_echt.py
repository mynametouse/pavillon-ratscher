# a look round (no test, GitHub only: it needs the network): real colonies of allotments in eleven states, a click into each as a person does it, and what the planner takes for the garden there
# (docs/planer/schreber.md; Falko, 30.12.2026, 18:09: „Prüfe das mal, du solltest ja Schrebergärten gut erkennen können an der Form und Kontur“). OpenStreetMap is kept from the planner, so that every
# garden is read from the photo; where somebody has drawn the plot there, it says how much of it was met. No place, no picture and no outline is kept in the repository.
#   bash viz3/planer/bauen.sh viz3/dist/planer && python3 viz3/test/run.py --serve planer_schreber_echt      out/planer_schreber_echt/: a picture of every click, liste.json
import json, math, os, random, sys, time, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; OUT = lib.out('planer_schreber_echt'); T0 = time.time(); random.seed(12)
SERVER = ['https://ovp.dresel.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter']
MIT = {'Berlin': (52.52, 13.40), 'Potsdam': (52.40, 13.06), 'Hannover': (52.38, 9.75), 'Dresden': (51.05, 13.76), 'Rostock': (54.09, 12.12), 'Chemnitz': (50.83, 12.92), 'Karlsruhe': (49.01, 8.40), 'Augsburg': (48.37, 10.89)}
OHNE = {'München': (48.137, 11.56), 'Nürnberg': (49.45, 11.08), 'Leipzig': (51.34, 12.37), 'Stuttgart': (48.79, 9.19), 'Mannheim': (49.49, 8.47), 'Kassel': (51.315, 9.49), 'Frankfurt': (50.115, 8.68), 'Jena': (50.93, 11.58), 'Erfurt': (50.98, 11.03), 'Mainz': (49.99, 8.26),
        'Saarbrücken': (49.235, 7.0), 'Schwerin': (53.63, 11.41), 'Braunschweig': (52.265, 10.52), 'Cottbus': (51.757, 14.33)}


def frage(q):
    for runde in range(3):
        for s in SERVER:
            try: return json.loads(urllib.request.urlopen(urllib.request.Request(s, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': 'Gartenplaner-Test (github.com/mynametouse/pavillon-ratscher)'}), timeout=100).read())
            except Exception as e: print('   ', s.split('/')[2], repr(e)[:120], flush=True)
        time.sleep(8)
    return {'elements': []}


def drin(P, x, y): return sum((a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0] for a, b in zip(P, P[1:] + P[:1])) % 2 == 1
def m2(P): return abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1]))) / 2
def gleich(A, B):
    X, Y = [p[0] for p in A + B], [p[1] for p in A + B]; u = s = 0; y = min(Y)
    while y < max(Y):
        x = min(X)
        while x < max(X): a, b = drin(A, x, y), drin(B, x, y); u += a or b; s += a and b; x += .4
        y += .4
    return s / max(1, u)
def ring(o, e): return [((p['lon'] - o[1]) * 111320 * math.cos(math.radians(o[0])), (p['lat'] - o[0]) * 110574) for p in e['geometry']][:-1]


KLICKS = [] # (town, lat, lon, the plot in metres round it or None)
for ort, (la, lo) in MIT.items():
    P = [e for e in frage(f'[out:json][timeout:90];way["allotments"="plot"](around:9000,{la},{lo});out geom;')['elements'] if len(e.get('geometry', [])) >= 5]; random.shuffle(P); n = 0; da = []
    for e in P:
        o = (sum(p['lat'] for p in e['geometry'][:-1]) / (len(e['geometry']) - 1), sum(p['lon'] for p in e['geometry'][:-1]) / (len(e['geometry']) - 1)); R = ring(o, e)
        # (gardens of ordinary size, every one in another corner of the town)
        if not 110 < m2(R) < 800 or any(math.hypot((o[0] - q[0]) * 111, (o[1] - q[1]) * 68) < .25 for q in da): continue
        x, y = [sum(p[i] for p in R) / len(R) for i in (0, 1)]; ecke = random.choice(R); z = random.random() * .5; x, y = x + (ecke[0] - x) * z, y + (ecke[1] - y) * z; da.append(o); n += 1
        KLICKS.append((ort, o[0] + y / 110574, o[1] + x / (111320 * math.cos(math.radians(o[0]))), [(p[0] - x, p[1] - y) for p in R]))
        if n >= 9: break
    print(ort, len(P), 'drawn plots,', n, 'clicks', flush=True)
for ort, (la, lo) in OHNE.items():
    W = [e for e in frage(f'[out:json][timeout:90];way["landuse"="allotments"](around:6000,{la},{lo});out geom;')['elements'] if len(e.get('geometry', [])) >= 5]; random.shuffle(W); n = 0
    for e in W:
        o = (e['geometry'][0]['lat'], e['geometry'][0]['lon']); R = ring(o, e)
        if m2(R) < 6000: continue
        for _ in range(60):
            x, y = random.uniform(min(p[0] for p in R), max(p[0] for p in R)), random.uniform(min(p[1] for p in R), max(p[1] for p in R))
            if all(drin(R, x + 9 * math.cos(w), y + 9 * math.sin(w)) for w in range(6)): KLICKS.append((ort, o[0] + y / 110574, o[1] + x / (111320 * math.cos(math.radians(o[0]))), None)); n += 1; break
        if n >= 3: break
    print(ort, len(W), 'colonies,', n, 'clicks', flush=True)

L = []
with lib.browser() as b:
    ctx = b.new_context(bypass_csp=True, locale='de-DE', viewport={'width': 1280, 'height': 631}); ctx.route('**/*interpreter*', lambda r: r.fulfill(status=200, content_type='application/json', body='{"elements": []}', headers={'Access-Control-Allow-Origin': '*'}))
    pg = ctx.new_page(); pg.on('pageerror', lambda e: print('PAGEERR', str(e)[:200], flush=True)); je = {}
    for i, (ort, la, lo, P) in enumerate(KLICKS):
        if time.time() - T0 > 36 * 60: print('time is up', i, 'of', len(KLICKS)); break
        je[ort] = je.get(ort, 0) + 1; name = f'{ort}_{je[ort]}'; e = {'ort': ort, 'name': name}; t = 0
        try:
            pg.goto('about:blank'); pg.goto(f'http://localhost:{port}/planer/neu.html#ort={la:.6f},{lo:.6f},19.7', wait_until='load'); pg.wait_for_function('window.PLANER && PLANER.karte')
            try: pg.wait_for_function('PLANER.karte.fertig() && !PLANER.sammler.laedt()', timeout=9000)
            except Exception: pass
            t = time.time(); pg.evaluate('p => PLANER.grenze.nimm(p[0], p[1])', [lo, la]); pg.wait_for_function('(g => !g.sucht && !g.wartet && (g.garten || g.S.length))(PLANER.grenze.stand())', timeout=8000); pg.wait_for_timeout(600)
            pg.wait_for_function('!PLANER.grenze.stand().sucht', timeout=20000); e['sekunden'] = round(time.time() - t, 1); s = json.loads(pg.evaluate('JSON.stringify(PLANER.grenze.stand())')); e['m2'] = round(s['flaeche']); e['garten'] = s.get('garten')
            if s.get('garten') and P:
                k = 111320 * math.cos(math.radians(la)); G = [((p[0] - lo) * k, (p[1] - la) * 110574) for p in pg.evaluate("([o, P]) => P.map(p => PLANER.GRUNDGEO.grad(o, p[0], p[1]))", [s['o'], s['P']])]; e['gleich'] = round(gleich(G, P), 2)
        except Exception as x: e['fehler'] = repr(x)[:120]
        try: pg.wait_for_function('PLANER.karte.fertig()', timeout=4000)
        except Exception: pass
        pg.screenshot(path=os.path.join(OUT, name + '.jpg'), type='jpeg', quality=72, clip={'x': 348, 'y': 46, 'width': 932, 'height': 585}); L.append(e); print(json.dumps(e, ensure_ascii=False), flush=True)
    ctx.close()
json.dump(L, open(os.path.join(OUT, 'liste.json'), 'w'), ensure_ascii=False, indent=1); G = [e['gleich'] for e in L if 'gleich' in e]
print(len(L), 'clicks,', sum(bool(e.get('garten')) for e in L), 'gardens;', len(G), 'with a drawn plot:', 'mean', round(sum(G) / max(1, len(G)), 2), 'over 0.7:', sum(g > .7 for g in G), 'over 0.8:', sum(g > .8 for g in G), round(time.time() - T0), 's')
print('PASS')
