# a look round (no test): colonies of allotments in sixteen states – what OpenStreetMap has of their plots, and how they look from the air. For karte/schreber*.js (Falko, 30.12.2026, 18:09)
#   python3 viz3/test/run.py --serve planer_schreber_probe      needs the network: GitHub only. Pictures and lists: out/planer_schreber_probe/
import base64, json, math, os, sys, time, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('planer_schreber_probe')
SERVER = ['https://overpass.private.coffee/api/interpreter', 'https://ovp.dresel.systems/api/interpreter']
STADT = {'BE Berlin': (52.555, 13.345), 'BB Potsdam': (52.40, 13.06), 'SN Leipzig': (51.335, 12.35), 'SN Dresden': (51.05, 13.76), 'ST Halle': (51.48, 11.97), 'TH Erfurt': (50.98, 11.03), 'BY Nuernberg': (49.44, 11.08), 'BY Muenchen': (48.14, 11.55),
         'BW Karlsruhe': (49.01, 8.40), 'HE Frankfurt': (50.12, 8.69), 'RP Ludwigshafen': (49.47, 8.42), 'SL Saarbruecken': (49.23, 7.0), 'NW Koeln': (50.95, 6.96), 'NI Hannover': (52.38, 9.75), 'HB Bremen': (53.08, 8.80), 'HH Hamburg': (53.56, 10.03),
         'SH Kiel': (54.32, 10.12), 'MV Rostock': (54.09, 12.12)}


def frage(q):
    for runde in range(3):
        for s in SERVER:
            try:
                r = urllib.request.Request(s, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': 'Gartenplaner-Test (github.com/mynametouse/pavillon-ratscher)'})
                return json.loads(urllib.request.urlopen(r, timeout=150).read())
            except Exception as e: print('   ', s.split('/')[2], repr(e)[:140], flush=True)
        time.sleep(12)
    return None


def meter(o, lon, lat): return [round((lon - o[1]) * 111320 * math.cos(math.radians(o[0])), 2), round((lat - o[0]) * 110574, 2)]


def inhalt(P): return abs(sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))) / 2


STAT, WAHL = {}, []
for name, (la, lo) in STADT.items():
    b = f'{la - 0.045},{lo - 0.07},{la + 0.045},{lo + 0.07}'
    d = frage(f'[out:json][timeout:120];(way["landuse"="allotments"]({b});relation["landuse"="allotments"]({b}););out tags bb;way["allotments"="plot"]({b});out count;way["allotments"="plot"]({b});out tags center 400;')
    if not d: print(name, 'no answer'); continue
    K = [e for e in d['elements'] if e.get('tags', {}).get('landuse') == 'allotments' and 'bounds' in e]; n = [e for e in d['elements'] if e['type'] == 'count']; plots = int(n[0]['tags']['total']) if n else -1
    Pl = [e for e in d['elements'] if e.get('tags', {}).get('allotments') == 'plot' and 'center' in e]
    def flaeche(e): q = e['bounds']; return (q['maxlon'] - q['minlon']) * 111320 * math.cos(math.radians(la)) * (q['maxlat'] - q['minlat']) * 110574
    def hat(e): q = e['bounds']; return sum(1 for p in Pl if q['minlat'] < p['center']['lat'] < q['maxlat'] and q['minlon'] < p['center']['lon'] < q['maxlon'])
    STAT[name] = {'kolonien': len(K), 'gaerten': plots, 'schluessel': {}}
    for p in Pl[:400]:
        for k in p['tags']: STAT[name]['schluessel'][k] = STAT[name]['schluessel'].get(k, 0) + 1
    print(name, json.dumps(STAT[name], ensure_ascii=False)[:400], flush=True)
    K = sorted([e for e in K if 6000 < flaeche(e) < 160000], key=flaeche); L = [K[len(K) * i // 4] for i in (1, 2, 3)] if len(K) > 3 else K
    for e in L[:2]: WAHL.append((name, e))
    time.sleep(2)
json.dump(STAT, open(os.path.join(OUT, 'statistik.json'), 'w'), ensure_ascii=False, indent=1)

HOL = """async ([lat, lon, w, m]) => { const q = await PLANER.karte.bild({ ort: { lat, lon }, kasten: [-w, -w, w, w], mProPx: m }).catch(e => ({ fehler: String(e).slice(0, 200) })); if (!q || q.fehler) return q;
  const c = document.createElement('canvas'); c.width = q.data.width; c.height = q.data.height; c.getContext('2d').putImageData(q.data, 0, 0); return { png: c.toDataURL('image/png').split(',')[1], x0: q.x0, y0: q.y0, mProPx: q.mProPx, land: q.land, b: c.width, h: c.height }; }"""
with lib.browser() as b:
    ctx = b.new_context(bypass_csp=True, locale='de-DE', viewport={'width': 1280, 'height': 631}); pg = ctx.new_page(); pg.set_default_timeout(120000)
    pg.goto(f'http://localhost:{port}/planer/neu.html', wait_until='load'); pg.wait_for_function('window.PLANER && PLANER.karte')
    for i, (name, e) in enumerate(WAHL):
        q = e['bounds']; o = [(q['minlat'] + q['maxlat']) / 2, (q['minlon'] + q['maxlon']) / 2]; wo = f"{name.replace(' ', '_')}_{i % 2}"
        dl, db = 75 / (111320 * math.cos(math.radians(o[0]))), 75 / 110574; k = f'{o[0] - db},{o[1] - dl},{o[0] + db},{o[1] + dl}'
        d = frage(f'[out:json][timeout:60];(way["allotments"]({k});way["landuse"]({k});way["leisure"="garden"]({k});way["highway"]({k});way["barrier"]({k});way["building"]({k});node["natural"="tree"]({k}););out tags geom;') or {'elements': []}
        F = [{'t': x.get('tags', {}), 'id': x['id'], 'P': [meter(o, p['lon'], p['lat']) for p in x.get('geometry', [])] or [meter(o, x['lon'], x['lat'])]} for x in d['elements'] if 'geometry' in x or 'lat' in x]
        plot = [f for f in F if f['t'].get('allotments') == 'plot']; bau = [f for f in F if 'building' in f['t']]
        r = pg.evaluate(HOL, [o[0], o[1], 60, 0.12]); da = r and r.get('png')
        if da: open(os.path.join(OUT, wo + '.png'), 'wb').write(base64.b64decode(r.pop('png')))
        json.dump({'ort': o, 'name': e['tags'].get('name', ''), 'bild': r, 'F': F}, open(os.path.join(OUT, wo + '.json'), 'w'), ensure_ascii=False)
        print(wo, e['tags'].get('name', ''), 'Foto' if da else r, len(plot), 'Gärten', 'im Mittel %.0f m²' % (sum(inhalt(p['P']) for p in plot) / len(plot)) if plot else '', len(bau), 'Bauten', len([f for f in F if 'highway' in f['t']]), 'Wege', len([f for f in F if 'barrier' in f['t']]), 'Zäune/Hecken', flush=True)
        time.sleep(1.5)
    ctx.close()
print('PASS')
