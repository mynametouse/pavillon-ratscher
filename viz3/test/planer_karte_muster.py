# the services the map asks, made up (viz3/test/planer_karte.py): an aerial photo, the base map, parcels, the place search – an invented village on a grid, no real place, no real
# property. Plain Python, nothing to install. route(ctx) answers every foreign address of the page out of this file and notes what was asked.
import re, json, math, zlib, struct, urllib.parse
R = 6378137.0
HALB = math.pi * R

def png(w, h, zeilen):
    def teil(art, d): return struct.pack('>I', len(d)) + art + d + struct.pack('>I', zlib.crc32(art + d))
    return b'\x89PNG\r\n\x1a\n' + teil(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + teil(b'IDAT', zlib.compress(b''.join(b'\0' + z for z in zeilen), 1)) + teil(b'IEND', b'')

# UTM zone 32/33, good to a centimetre near by (Krüger, order 3), for the parcels
def utm(lon, lat, zone):
    f = 1 / 298.257223563; n = f / (2 - f); A = R / (1 + n) * (1 + n * n / 4 + n ** 4 / 64); e = 2 * math.sqrt(n) / (1 + n)
    a = [n / 2 - 2 * n * n / 3 + 5 * n ** 3 / 16, 13 * n * n / 48 - 3 * n ** 3 / 5, 61 * n ** 3 / 240]
    p, l = math.radians(lat), math.radians(lon - (zone * 6 - 183)); t = math.sinh(math.atanh(math.sin(p)) - e * math.atanh(e * math.sin(p)))
    xi, et = math.atan2(t, math.cos(l)), math.atanh(math.sin(l) / math.sqrt(1 + t * t))
    E = et + sum(a[j - 1] * math.cos(2 * j * xi) * math.sinh(2 * j * et) for j in (1, 2, 3)); N = xi + sum(a[j - 1] * math.sin(2 * j * xi) * math.cosh(2 * j * et) for j in (1, 2, 3))
    return 500000 + 0.9996 * A * E, 0.9996 * A * N

# the village: blocks of 2 × 3 parcels, 24 × 34 m each, a street of 8 m round every block (metres of UTM, from round numbers on)
B, H, STR = 24.0, 34.0, 8.0
BX, BY = 3 * B + STR, 2 * H + STR
def parzellen(e0, n0, e1, n1):
    L = []
    for i in range(math.floor(e0 / BX), math.floor(e1 / BX) + 1):
        for j in range(math.floor(n0 / BY), math.floor(n1 / BY) + 1):
            for a in range(3):
                for b in range(2):
                    x, y = i * BX + a * B, j * BY + b * H
                    if x < e1 and x + B > e0 and y < n1 and y + H > n0: L.append((i % 90 * 10 + a * 2 + b + 1, j % 90 + 1, x, y))
    return L

def gml(land, zone, box, viele):
    P = parzellen(*box)[:viele]
    m = ''.join(f'''<wfs:member><Flurstueck gml:id="F{int(x)}_{int(y)}"><flstkennz>{land}9999{j:03d}{z:05d}____{int(x) % 100:02d}</flstkennz><land>Musterland</land><gemarkung>Musterdorf</gemarkung><flur>{j:03d}</flur><flstnrzae>{z}</flstnrzae><gemeinde>Musterdorf</gemeinde><geometrie><gml:MultiSurface srsName="urn:ogc:def:crs:EPSG::258{zone}"><gml:surfaceMember><gml:Polygon><gml:exterior><gml:LinearRing><gml:posList>{x} {y} {x + B} {y} {x + B} {y + H} {x} {y + H} {x} {y}</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon></gml:surfaceMember></gml:MultiSurface></geometrie><flaeche>{B * H}</flaeche></Flurstueck></wfs:member>''' for z, j, x, y in P)
    return f'<?xml version="1.0" encoding="utf-8"?><wfs:FeatureCollection numberMatched="unknown" numberReturned="{len(P)}" xmlns="http://repository.gdi-de.org/schemas/adv/produkt/alkis-vereinfacht/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:wfs="http://www.opengis.net/wfs/2.0">{m}</wfs:FeatureCollection>'

# a photo of it: ground in soft stripes along the metres, so that a shifted or stretched picture is seen at once. Colour of the state first
def foto(w, s, o, n, b, h, farbe=(96, 124, 72)):
    zeilen = []
    for j in range(h):
        y = n - (n - s) * (j + 0.5) / h; q = int(y // 16) & 1
        if j and q == vor: zeilen.append(zeilen[-1]); continue
        vor = q
        z = bytearray()
        for i in range(b):
            x = w + (o - w) * (i + 0.5) / b; k = 14 if (int(x // 16) & 1) ^ q else 0
            z += bytes((farbe[0] + k, farbe[1] + k, farbe[2] + k))
        zeilen.append(bytes(z))
    return png(b, h, zeilen)

ORTE = [
    {'place_id': 1, 'osm_type': 'way', 'lat': '50.98360', 'lon': '11.02760', 'category': 'leisure', 'type': 'park', 'place_rank': 26, 'addresstype': 'park', 'name': 'Musterpark', 'display_name': 'Musterpark, Musterdorf, Thüringen, Deutschland',
     'address': {'park': 'Musterpark', 'suburb': 'Unterdorf', 'town': 'Musterdorf', 'state': 'Thüringen', 'ISO3166-2-lvl4': 'DE-TH', 'postcode': '99999', 'country_code': 'de'}, 'boundingbox': ['50.98260', '50.98460', '11.02600', '11.02920']},
    {'place_id': 2, 'osm_type': 'node', 'lat': '50.97000', 'lon': '11.04000', 'category': 'place', 'type': 'village', 'place_rank': 19, 'addresstype': 'village', 'name': 'Musterdorf', 'display_name': 'Musterdorf, Thüringen, Deutschland',
     'address': {'village': 'Musterdorf', 'state': 'Thüringen', 'ISO3166-2-lvl4': 'DE-TH', 'country_code': 'de'}, 'boundingbox': ['50.95', '50.99', '11.0', '11.08']},
]

def route(ctx, aus=()):
    """aus: names of services that fail: 'luftbild', 'flur', 'suche', 'karte'; 'luftbild-haengt': it never answers at all. Returns the list of what was asked: (kind, url)."""
    gefragt = []; fotos = {}
    CORS = {'Access-Control-Allow-Origin': '*'}
    def antwort(r):
        u = r.request.url; p = urllib.parse.urlparse(u); q = {k.upper(): v[0] for k, v in urllib.parse.parse_qs(p.query).items()}
        if p.hostname in ('localhost', '127.0.0.1'): return r.continue_()
        if 'wmts_basemapde' in u:
            gefragt.append(('karte', u))
            if 'karte' in aus: return r.fulfill(status=503, body='')
            if 'k' not in fotos: fotos['k'] = png(256, 256, [bytes((236, 233, 222) if i % 64 and j % 64 else (205, 200, 186)) for j in range(256) for i in [0]] and [b''.join(bytes((236, 233, 222) if i % 64 and j % 64 else (205, 200, 186)) for i in range(256)) for j in range(256)])
            return r.fulfill(status=200, body=fotos['k'], content_type='image/png', headers=CORS)
        if 'nominatim' in p.hostname:
            gefragt.append(('suche', u))
            if 'suche' in aus: return r.fulfill(status=503, body='', headers=CORS)
            if p.path == '/reverse': return r.fulfill(status=200, body=json.dumps(ORTE[1]), content_type='application/json', headers=CORS)
            return r.fulfill(status=200, body=json.dumps(ORTE if 'muster' in q.get('Q', '').lower() else []), content_type='application/json', headers=CORS)
        if q.get('REQUEST') == 'GetMap':
            gefragt.append(('luftbild', u))
            if 'luftbild-haengt' in aus: return
            if 'luftbild' in aus: return r.fulfill(status=200, body='<ServiceExceptionReport/>', content_type='text/xml', headers=CORS)
            w, s, o, n = map(float, q['BBOX'].split(',')); k = 1.59
            rot = 'cir' in q['LAYERS']
            key = (round(w, 1), round(n, 1), round(o, 1), q['WIDTH'], rot)
            if key not in fotos: fotos[key] = foto(w / k, s / k, o / k, n / k, int(q['WIDTH']), int(q['HEIGHT']), (150, 84, 80) if rot else (96, 124, 72))
            return r.fulfill(status=200, body=fotos[key], content_type='image/png', headers=CORS)
        if q.get('REQUEST') == 'GetFeature':
            gefragt.append(('flur', u))
            if 'flur' in aus: return r.fulfill(status=200, body='<?xml version="1.0"?><ows:ExceptionReport><ows:Exception><ows:ExceptionText>Dienst in Wartung</ows:ExceptionText></ows:Exception></ows:ExceptionReport>', content_type='text/xml', headers=CORS)
            b = [float(v) for v in q['BBOX'].split(',')[:4]]; m = re.search(r'258(\d\d)', q['BBOX']); zone = int(m.group(1)) if m else 33
            if not m: b = [*utm(b[0], b[1], zone), *utm(b[2], b[3], zone)]
            return r.fulfill(status=200, body=gml('16', zone, b, int(q['COUNT'])), content_type='text/xml', headers=CORS)
        gefragt.append(('fremd', u)); return r.abort()
    ctx.route('**/*', antwort)
    return gefragt
