# a look round (no test): plots of allotments that somebody has drawn into OpenStreetMap, with the photo from the air above them – what karte/schreber*.js is measured against (Falko, 30.12.2026, 18:09)
#   python3 viz3/test/run.py --serve planer_schreber_probe      needs the network: GitHub only. Pictures and lists: out/planer_schreber_probe/
import base64, json, math, os, sys, time, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]
OUT = lib.out('planer_schreber_probe')
SERVER = ['https://ovp.dresel.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter']
STADT = {'BE_Mitte': (52.555, 13.345), 'BE_Neukoelln': (52.455, 13.45), 'BE_Pankow': (52.575, 13.42), 'BE_Spandau': (52.54, 13.22), 'BB_Potsdam': (52.40, 13.06), 'SN_Dresden': (51.05, 13.76), 'BW_Karlsruhe': (49.01, 8.40), 'NI_Hannover': (52.38, 9.75), 'NI_Braunschweig': (52.265, 10.52),
         'SH_Kiel': (54.32, 10.12), 'SH_Luebeck': (53.866, 10.68), 'MV_Rostock': (54.09, 12.12), 'MV_Schwerin': (53.63, 11.41), 'HE_Kassel': (51.315, 9.49), 'BY_Augsburg': (48.37, 10.89), 'TH_Jena': (50.93, 11.58), 'SN_Chemnitz': (50.83, 12.92), 'RP_Mainz': (49.99, 8.25)}
W = 60


def frage(q):
    for runde in range(3):
        for s in SERVER:
            try:
                r = urllib.request.Request(s, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': 'Gartenplaner-Test (github.com/mynametouse/pavillon-ratscher)'})
                return json.loads(urllib.request.urlopen(r, timeout=150).read())
            except Exception as e: print('   ', s.split('/')[2], repr(e)[:140], flush=True)
        time.sleep(10)
    return None


def meter(o, lon, lat): return [round((lon - o[1]) * 111320 * math.cos(math.radians(o[0])), 2), round((lat - o[0]) * 110574, 2)]


WAHL = []
for name, (la, lo) in STADT.items():
    d = frage(f'[out:json][timeout:120];way["allotments"="plot"]({la - 0.06},{lo - 0.1},{la + 0.06},{lo + 0.1});out tags center;')
    if not d: print(name, 'no answer'); continue
    P = [(e['center']['lat'], e['center']['lon']) for e in d['elements'] if 'center' in e]; je = {}
    for a, b in P: je.setdefault((round(a / 0.0009), round(b / 0.00145)), []).append((a, b)) # (boxes of about 100 m)
    L = sorted(je.values(), key=len, reverse=True); gut = [q for q in L if len(q) >= 8]
    print(name, len(P), 'plots,', len(gut), 'boxes with eight and more', flush=True)
    for q in gut[:: max(1, len(gut) // 4)][:4]: WAHL.append((name, [sum(p[0] for p in q) / len(q), sum(p[1] for p in q) / len(q)]))
    time.sleep(2)

HOL = """async ([lat, lon, w, m, ir]) => { const q = await PLANER.karte.bild({ ort: { lat, lon }, kasten: [-w, -w, w, w], mProPx: m, infrarot: ir }).catch(e => ({ fehler: String(e).slice(0, 200) })); if (!q || q.fehler) return q;
  const c = document.createElement('canvas'); c.width = q.data.width; c.height = q.data.height; c.getContext('2d').putImageData(q.data, 0, 0); return { png: c.toDataURL('image/png').split(',')[1], x0: q.x0, y0: q.y0, mProPx: q.mProPx, land: q.land, b: c.width, h: c.height }; }"""
with lib.browser() as b:
    ctx = b.new_context(bypass_csp=True, locale='de-DE', viewport={'width': 1280, 'height': 631}); pg = ctx.new_page(); pg.set_default_timeout(120000)
    pg.goto(f'http://localhost:{port}/planer/neu.html', wait_until='load'); pg.wait_for_function('window.PLANER && PLANER.karte')
    je = {}
    for name, o in WAHL:
        je[name] = je.get(name, -1) + 1; wo = f'{name}_{je[name]}'
        dl, db = (W + 15) / (111320 * math.cos(math.radians(o[0]))), (W + 15) / 110574; k = f'{o[0] - db},{o[1] - dl},{o[0] + db},{o[1] + dl}'
        d = frage(f'[out:json][timeout:60];(way["allotments"]({k});way["landuse"="allotments"]({k});way["highway"]({k});way["barrier"]({k});way["building"]({k}););out tags geom;') or {'elements': []}
        F = [{'t': x.get('tags', {}), 'id': x['id'], 'P': [meter(o, p['lon'], p['lat']) for p in x['geometry']]} for x in d['elements'] if 'geometry' in x]
        B = {}
        for art, ir in (('rgb', False), ('cir', True)):
            r = pg.evaluate(HOL, [o[0], o[1], W, 0.15, ir]); da = r and r.get('png')
            if da: open(os.path.join(OUT, f'{wo}_{art}.png'), 'wb').write(base64.b64decode(r.pop('png')))
            B[art] = r
        json.dump({'ort': o, 'bild': B, 'F': F}, open(os.path.join(OUT, wo + '.json'), 'w'), ensure_ascii=False)
        print(wo, 'Foto' if B['rgb'] and 'x0' in B['rgb'] else B['rgb'], 'infrarot' if B['cir'] and 'x0' in B['cir'] else '-', len([f for f in F if f['t'].get('allotments') == 'plot']), 'Gärten', len([f for f in F if 'building' in f['t']]), 'Bauten', len([f for f in F if 'highway' in f['t']]), 'Wege', flush=True)
        time.sleep(1.2)
    ctx.close()
print('PASS')
