# the services the map asks, made up (viz3/test/planer_karte.py): an aerial photo, the base map, parcels, the place search – an invented village on a grid, no real place, no real
# property. Plain Python, nothing to install. route(ctx) answers every foreign address of the page out of this file and notes what was asked.
import re, json, math, zlib, struct, urllib.parse
R = 6378137.0
HALB = math.pi * R

# houses for the search, on parcels of the village (nummer() below). 95 stands on the road in OpenStreetMap, 2 and 8 are missing there: only their street is found, some way off
def haus(nr, lat, lon): return {'place_id': 10 + nr, 'osm_type': 'node', 'lat': str(lat), 'lon': str(lon), 'category': 'place', 'type': 'house', 'place_rank': 30, 'addresstype': 'place', 'name': '', 'display_name': f'{nr}, Musterweg, Musterdorf, Thüringen, Deutschland',
    'address': {'house_number': str(nr), 'road': 'Musterweg', 'town': 'Musterdorf', 'state': 'Thüringen', 'ISO3166-2-lvl4': 'DE-TH', 'postcode': '99999', 'country_code': 'de'}, 'boundingbox': [str(lat - 1e-4), str(lat + 1e-4), str(lon - 1e-4), str(lon + 1e-4)]}
WEG = {'place_id': 9, 'osm_type': 'way', 'lat': '50.98190', 'lon': '11.02770', 'category': 'highway', 'type': 'residential', 'place_rank': 26, 'addresstype': 'road', 'name': 'Musterweg', 'display_name': 'Musterweg, Musterdorf, Thüringen, Deutschland',
    'address': {'road': 'Musterweg', 'town': 'Musterdorf', 'state': 'Thüringen', 'ISO3166-2-lvl4': 'DE-TH', 'postcode': '99999', 'country_code': 'de'}, 'boundingbox': ['50.9818', '50.9845', '11.0265', '11.0300']}
HAEUSER = {'musterweg 96': [haus(96, 50.98365, 11.0277)], 'musterweg 3': [haus(3, 50.98365, 11.0285)], 'musterweg 97': [haus(97, 50.98335, 11.0281)], 'musterweg 95': [haus(95, 50.98335, 11.027534)], 'musterweg 2': [WEG], 'musterweg 8': [WEG], 'zweimal 96': [haus(96, 50.98365, 11.0277), haus(3, 50.98365, 11.0285)]}

def png(w, h, zeilen):
    def teil(art, d): return struct.pack('>I', len(d)) + art + d + struct.pack('>I', zlib.crc32(art + d))
    return b'\x89PNG\r\n\x1a\n' + teil(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 2, 0, 0, 0)) + teil(b'IDAT', zlib.compress(b''.join(b'\0' + z for z in zeilen), 1)) + teil(b'IEND', b'')

def pnga(w, h, d):
    """RGBA out of one bytearray"""
    def teil(art, d): return struct.pack('>I', len(d)) + art + d + struct.pack('>I', zlib.crc32(art + d))
    return b'\x89PNG\r\n\x1a\n' + teil(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)) + teil(b'IDAT', zlib.compress(b''.join(b'\0' + bytes(d[j * w * 4:(j + 1) * w * 4]) for j in range(h)), 1)) + teil(b'IEND', b'')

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

# the house number of a parcel; '' is the garden behind number 97, which the land register names with it
def nummer(z): return '' if z % 10 == 4 and z % 97 == 0 else str(z % 97 + 1)
def lage(z): return 'Musterweg ' + (nummer(z) or '97')
SCHIEF = 201 # the land register has entered 40 m² more for this one than its map shows

EIN_STUECK = [] # (lon, lat, half a side in metres)
def gml(land, zone, box, viele, stumm=False):
    """stumm: a state that says nothing about where a parcel lies and what it is used for"""
    P = parzellen(*box)
    # (a colony of allotments that is one parcel, as the register has most of them)
    G = [(e - a, n - a, e + a, n + a) for lon, lat, a in EIN_STUECK for e, n in [utm(lon, lat, zone)] if box[0] < e + a and box[2] > e - a and box[1] < n + a and box[3] > n - a]
    P = [p for p in P if not any(p[2] < g[2] and p[2] + B > g[0] and p[3] < g[3] and p[3] + H > g[1] for g in G)][:viele]
    m = ''.join(f'''<wfs:member><Flurstueck gml:id="K{int(a)}_{int(b)}"><flstkennz>{land}9999900{i:05d}____00</flstkennz><land>Musterland</land><gemarkung>Musterdorf</gemarkung><flur>900</flur><flstnrzae>{900 + i}</flstnrzae><gemeinde>Musterdorf</gemeinde><geometrie><gml:MultiSurface srsName="urn:ogc:def:crs:EPSG::258{zone}"><gml:surfaceMember><gml:Polygon><gml:exterior><gml:LinearRing><gml:posList>{a} {b} {c} {b} {c} {d} {a} {d} {a} {b}</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon></gml:surfaceMember></gml:MultiSurface></geometrie><flaeche>{round((c - a) * (d - b))}</flaeche></Flurstueck></wfs:member>''' for i, (a, b, c, d) in enumerate(G)) + ''.join(f'''<wfs:member><Flurstueck gml:id="F{int(x)}_{int(y)}"><flstkennz>{land}9999{j:03d}{z:05d}____{int(x) % 100:02d}</flstkennz><land>Musterland</land><gemarkung>Musterdorf</gemarkung><flur>{j:03d}</flur><flstnrzae>{z}</flstnrzae><gemeinde>Musterdorf</gemeinde><geometrie><gml:MultiSurface srsName="urn:ogc:def:crs:EPSG::258{zone}"><gml:surfaceMember><gml:Polygon><gml:exterior><gml:LinearRing><gml:posList>{x} {y} {x + B} {y} {x + B} {y + H} {x} {y + H} {x} {y}</gml:posList></gml:LinearRing></gml:exterior></gml:Polygon></gml:surfaceMember></gml:MultiSurface></geometrie><flaeche>{B * H + (40 if z == SCHIEF else 0)}</flaeche>{'' if stumm else f'<lagebeztxt>{lage(z)}</lagebeztxt><tntxt>Wohnbaufläche;{B * H}</tntxt>'}</Flurstueck></wfs:member>''' for z, j, x, y in P)
    return f'<?xml version="1.0" encoding="utf-8"?><wfs:FeatureCollection numberMatched="unknown" numberReturned="{len(P) + len(G)}" xmlns="http://repository.gdi-de.org/schemas/adv/produkt/alkis-vereinfacht/2.0" xmlns:gml="http://www.opengis.net/gml/3.2" xmlns:wfs="http://www.opengis.net/wfs/2.0">{m}</wfs:FeatureCollection>'

# Bavaria's way: only a picture of the parcels, black lines of one pixel on pink, or on nothing (box in EPSG:3857)
def linienbild(w, s, o, n, b, h, farbe, zone=32):
    grad = lambda mx, my: (math.degrees(mx / R), math.degrees(math.atan(math.sinh(my / R))))
    p0, p1, p2 = utm(*grad(w, n), zone), utm(*grad(o, n), zone), utm(*grad(w, s), zone); d = bytearray(bytes((252, 224, 224, 255) if farbe else (0, 0, 0, 0)) * (b * h))
    a, c, e, f = p1[0] - p0[0], p2[0] - p0[0], p1[1] - p0[1], p2[1] - p0[1]; det = a * f - c * e
    def px(x, y): x, y = x - p0[0], y - p0[1]; return (f * x - c * y) / det * b, (a * y - e * x) / det * h
    def linie(q, r):
        quer = abs(r[1] - q[1]) > abs(r[0] - q[0]); (u0, v0), (u1, v1) = sorted(((q[1], q[0]), (r[1], r[0])) if quer else (q, r)); k = (v1 - v0) / (u1 - u0); U, V = (h, b) if quer else (b, h)
        for u in range(max(0, int(u0)), min(U, int(u1) + 1)):
            m = v0 + (u + 0.5 - u0) * k
            if 0 <= m < V: i = ((u * b + int(m)) if quer else (int(m) * b + u)) * 4; d[i:i + 4] = b'\0\0\0\xff'
    for _, _, x, y in parzellen(min(p0[0], p2[0]) - 9, min(p1[1], p2[1]) - 9, max(p1[0], p0[0]) + 9, max(p0[1], p1[1]) + 9):
        E = [px(x, y), px(x + B, y), px(x + B, y + H), px(x, y + H)]
        for i in range(4): linie(E[i], E[(i + 1) % 4])
    return pnga(b, h, d)

# a photo of it: ground in soft stripes along the metres, so that a shifted or stretched picture is seen at once. Colour of the state first
# what lies on that photo: (lat, lon, [(ring in metres round it, colour) …]), a street, roofs. Painted line by line, the later ones on top
BELAG = []
def belege(zeilen, w, s, o, n, b, h):
    px, py = b / (o - w), h / (n - s)
    for lat, lon, ringe in BELAG:
        k = math.cos(math.radians(lat)); mx, my = R * math.radians(lon), R * math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
        for ring, farbe in ringe:
            P = [(((mx + x / k) / 1.59 - w) * px, (n - (my + y / k) / 1.59) * py) for x, y in ring]
            for j in range(max(0, math.floor(min(y for _, y in P))), min(h, math.ceil(max(y for _, y in P)))):
                y = j + .5; X = sorted(p[0] + (q[0] - p[0]) * (y - p[1]) / (q[1] - p[1]) for p, q in zip(P, P[1:] + P[:1]) if (p[1] > y) != (q[1] > y))
                for a, c in zip(X[::2], X[1::2]):
                    a, c = max(0, round(a)), min(b, round(c))
                    if c > a: z = zeilen[j]; zeilen[j] = z[:a * 3] + bytes(farbe) * (c - a) + z[c * 3:]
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
    belege(zeilen, w, s, o, n, b, h)
    return png(b, h, zeilen)

# the vector tiles of basemap.de with four of their layers: a house number on every parcel, the names of the streets between the blocks, a protected area round the property in Dresden, a colony of allotments.
# Mapbox vector tile 2.1, written by hand
KOLONIE = (11.0450, 50.9750) # a colony of allotments, 240 m square
KENNT = [True] # False: the federal map does not know the colony (one large parcel like any other)
LAENGS, QUER = ['Lindenweg', 'Musterstraße', 'Am Anger'], ['Gartenstraße', 'Kurze Gasse', 'Obstwiesenweg', 'Dorfstraße']
def varint(v):
    b = b''
    while v > 127: b += bytes([v & 127 | 128]); v >>= 7
    return b + bytes([v])
def feld(nr, d): return varint(nr << 3 | 2) + varint(len(d)) + d
def ebene(name, dinge):
    K, V, F = [], [], b''
    for art, P, werte in dinge:
        T = b''
        for k, v in werte.items():
            if k not in K: K.append(k)
            if v not in V: V.append(v)
            T += varint(K.index(k)) + varint(V.index(v))
        G, x, y = b'', 0, 0
        for i, (a, c) in enumerate(P):
            if i < 2: G += varint((1 if i == 0 else 2) | (1 if i == 0 else len(P) - 1) << 3)
            G += b''.join(varint(d << 1 if d >= 0 else -d * 2 - 1) for d in (a - x, c - y)); x, y = a, c
        if art == 3: G += b'\x0f'
        F += feld(2, feld(2, T) + bytes([24, art]) + feld(4, G))
    return feld(3, b'\x78\x02' + feld(1, name.encode()) + F + b''.join(feld(3, k.encode()) for k in K) + b''.join(feld(4, feld(1, v.encode())) for v in V) + b'\x28' + varint(4096))
# houses of the open map, when a test wants some: (lat, lon, ring in metres round it)
HAUS = []
def vektorkachel(z, x, y, zone=32):
    if z < 14: return b''
    grad = lambda u, v: (u / 2 ** z * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * v / 2 ** z)))))
    o, p, q = (utm(*grad(x + a, y + b), zone) for a, b in ((0, 0), (1, 0), (0, 1)))
    a, b, c, d = p[0] - o[0], q[0] - o[0], p[1] - o[1], q[1] - o[1]; det = a * d - b * c
    def tk(e, n): e, n = e - o[0], n - o[1]; return round((d * e - b * n) / det * 4096), round((a * n - c * e) / det * 4096)
    e0, e1, n0, n1 = o[0] - 40, p[0] + 40, q[1] - 40, o[1] + 40
    A = [(1, [tk(ex + B / 2, ny + (H - 7 if round(ny / H * 2) % 2 else 7))], {'strasse': 'Musterweg', 'hausnummer': nummer(nr)}) for nr, j, ex, ny in parzellen(e0, n0, e1, n1) if nummer(nr)]
    S = [(2, [tk(i * BX - STR / 2, n0), tk(i * BX - STR / 2, n1)], {'klasse': 'Gemeindestraße', 'name': LAENGS[i % 3]}) for i in range(math.floor(e0 / BX), math.ceil(e1 / BX) + 1)]
    S += [(2, [tk(e0, j * BY - STR / 2), tk(e1, j * BY - STR / 2)], {'klasse': 'Gemeindestraße', 'name': QUER[j % 4]}) for j in range(math.floor(n0 / BY), math.ceil(n1 / BY) + 1)]
    # (landscape protection areas are in there for five states only, Saxony is one of them. This one has a long name)
    de, dn = utm(13.7628, 51.0375, zone); D = [tk(de + u, dn + v) for u, v in ((-90, 90), (90, 90), (90, -90), (-90, -90))] if zone == 32 else []
    haus = [(3, [tk(u + a, v + c) for a, c in ring], {'klasse': 'Wohngebäude'}) for lat, lon, ring in HAUS for u, v in [utm(lon, lat, zone)] if e0 < u < e1 and n0 < v < n1]
    ke, kn = utm(*KOLONIE, zone); K = [tk(ke + u, kn + v) for u, v in ((-120, 120), (120, 120), (120, -120), (-120, -120))] if zone == 32 and KENNT[0] else []
    return (ebene('Gebaeudeflaeche', haus) if haus else b'') + (ebene('Siedlungsflaeche', [(3, K, {'klasse': 'Kleingarten', 'name': 'Musterkolonie'})]) if K else b'') + ebene('Adresse', A) + ebene('Verkehrslinie', S) + ebene('Grenze_Flaeche', [(3, f, {'klasse': 'Landschaftsschutzgebiet', 'name': n}) for f, n in ((D, 'LSG Musterstädter Elbhänge und Musterhochflächen'),) if f])

ORTE = [
    {'place_id': 1, 'osm_type': 'way', 'lat': '50.98360', 'lon': '11.02760', 'category': 'leisure', 'type': 'park', 'place_rank': 26, 'addresstype': 'park', 'name': 'Musterpark', 'display_name': 'Musterpark, Musterdorf, Thüringen, Deutschland',
     'address': {'park': 'Musterpark', 'suburb': 'Unterdorf', 'town': 'Musterdorf', 'state': 'Thüringen', 'ISO3166-2-lvl4': 'DE-TH', 'postcode': '99999', 'country_code': 'de'}, 'boundingbox': ['50.98260', '50.98460', '11.02600', '11.02920']},
    {'place_id': 2, 'osm_type': 'node', 'lat': '50.97000', 'lon': '11.04000', 'category': 'place', 'type': 'village', 'place_rank': 19, 'addresstype': 'village', 'name': 'Musterdorf', 'display_name': 'Musterdorf, Thüringen, Deutschland',
     'address': {'village': 'Musterdorf', 'state': 'Thüringen', 'ISO3166-2-lvl4': 'DE-TH', 'country_code': 'de'}, 'boundingbox': ['50.95', '50.99', '11.0', '11.08']},
]

# a photo service that has given its layer a new name and knows neither Web Mercator nor JPEG: what it says about itself, and what it says when it is asked as before
ANDERS = """<?xml version="1.0"?><WMS_Capabilities version="1.3.0"><Capability><Request><GetMap><Format>image/png</Format></GetMap></Request><Layer><Title>Musterdienst</Title><CRS>EPSG:25832</CRS><CRS>EPSG:4326</CRS>
<Layer><Name>dop20_neu_cir</Name><Title>Orthophotos 20 cm Infrarot</Title></Layer><Layer><Name>dop20_neu</Name><Title>Orthophotos 20 cm</Title></Layer></Layer></Capability></WMS_Capabilities>"""
NEIN = '<?xml version="1.0"?><ServiceExceptionReport><ServiceException code="LayerNotDefined">Diese Ebene gibt es nicht</ServiceException></ServiceExceptionReport>'

class Gefragt(list):
    """what was asked; los() lets go of the requests that were left hanging (before the page is closed, else Playwright complains)"""
    def __init__(self): self.offen = []
    def los(self):
        for r in self.offen:
            try: r.abort()
            except Exception: pass
        self.offen = []
# the federal map of heavy rain, in its own colours: a pool of 16 m on the property (2 m east of the middle of the box), deeper in its middle, a ditch 38 m west of it; more of it in the extreme rain
def regen(w, s, o, n, b, h, extrem):
    k = 1.5893; mx, my = (w + o) / 2, (s + n) / 2; d = bytearray(b * h * 4); r1, r2 = (12, 7) if extrem else (8, 4); tief = b'\x6e\x99\xff\xff' if extrem else b'\x99\xcc\xff\xff'
    for j in range(h):
        y = (n - (n - s) * (j + 0.5) / h - my) / k
        for i in range(b):
            x = (w + (o - w) * (i + 0.5) / b - mx) / k; r = math.hypot(x - 2, y)
            if r < r1 or -40 < x < -36: d[(j * b + i) * 4:(j * b + i) * 4 + 4] = tief if r < r2 else b'\xcc\xec\xff\xff'
    return pnga(b, h, d)

# how high everything stands above the ground, as Saxony's service paints it (grund/karte/oberflaeche.js): 256 colours from -1.5 to 15 m. What stands there, metres from the middle of the
# box, which is the middle of the property: (kind, x, y, half width, half depth or 0: round, height). A bare crown lets a third of the laser's hits through. The two tallest stand crown
# at crown: in the heights, which end at 15 m, they are one, and only the shaded relief tells them apart
LEITER = [(int(a), bytes.fromhex(f)) for a, f in (q.split(':') for q in '0:0b2c7a 30:17708c 45:1d9495 49:1f9891 55:1f9e8a 65:1aab7b 77:13bb5f 87:0cc83f 98:04d613 102:00db00 118:48e600 137:a7f400 153:ffff00 176:f7d109 203:eea213 223:dd7b25 240:cf6232 255:c2523c'.split())]
STEHT = [('baum', -6, 8, 4, 0, 11), ('baum', 8, 11, 5.5, 0, 21), ('baum', 10, 22, 5.5, 0, 19), ('hecke', -1, -18.4, 13, .5, 1.8), ('dach', 9, -8, 2, 1.5, 2.5), ('baum', -9, -5, 1.4, 0, 2.2), ('baum', -11, 1, 1.05, 0, 1.4), ('baum', 29, 0, 4, 0, 12)]
def leiter(h):
    k = max(0, min(255, round((h + 1.5) / 16.5 * 255)))
    for (a, f), (b, g) in zip(LEITER, LEITER[1:]):
        if k <= b: return bytes(round(p + (q - p) * (k - a) / (b - a)) for p, q in zip(f, g)) + b'\xff'
def gitter(w, s, o, n, b):
    """Saxony is asked in its own system (EPSG:25833), whose north is turned a little against the garden's: metres a cell, cell -> metres from the middle, and back"""
    m = (o - w) / b; me, mn = (w + o) / 2, (s + n) / 2; lat = math.radians(mn / 111250); g = (me - 500000) / 6378137 * math.tan(lat); c, d = math.cos(g), math.sin(g)
    def ort(i, j): e, q = w + (i + .5) * m - me, n - (j + .5) * m - mn; return e * c + q * d, q * c - e * d
    return m, ort, lambda x, y: ((x * c - y * d + me - w) / m, (n - mn - x * d - y * c) / m)
def hoehen(w, s, o, n, b, h):
    m, ort, zelle = gitter(w, s, o, n, b); H = {}
    for art, x, y, u, v, hoch in STEHT:
        ci, cj = zelle(x, y); r = int((max(u, v) + 1) / m)
        for j in range(max(0, int(cj) - r), min(h, int(cj) + r)):
            for i in range(max(0, int(ci) - r), min(b, int(ci) + r)):
                p, q = ort(i, j); dx, dy = p - x, q - y; q = zlib.crc32(b'%d %d' % (i, j)) / 2 ** 32
                if v and (abs(dx) > u or abs(dy) > v) or not v and math.hypot(dx, dy) > u: continue
                z = hoch - q * (.03 if art == 'dach' else .2) if v else hoch * (.5 + .5 * math.sqrt(1 - (dx * dx + dy * dy) / u / u)) * (q if q < .33 else 1 - .08 * q)
                H[j * b + i] = max(z, H.get(j * b + i, 0))
    d = bytearray(leiter(0) * (b * h))
    for i, z in H.items(): d[i * 4:i * 4 + 4] = leiter(z)
    return pnga(b, h, d)
NRW = (6.971, 50.9595) # a public garden in Cologne: the middle of the property there
def tiff(b, h, Z, gepackt):
    """one band of 32 bit floats in strips of 34 rows, packed (LZW: every byte as itself, a new table before it has grown) or not, as North Rhine-Westphalia's service sends them"""
    def lzw(B):
        C = [c for k in range(0, len(B), 250) for c in (256, *B[k:k + 250])] + [257]; n = 0; l = 9 * len(C)
        for c in C: n = n << 9 | c
        return (n << -l % 8).to_bytes((l + 7) // 8, 'big')
    S = [struct.pack('<%df' % len(q), *q) for q in (Z[k:k + 34 * b] for k in range(0, b * h, 34 * b))]; S = [lzw(s) for s in S] if gepackt else S; k = len(S); o = 8 + 2 + 10 * 12 + 4; wo = o + 8 * k
    F = [(256, 4, 1, b), (257, 4, 1, h), (258, 3, 1, 32), (259, 3, 1, 5 if gepackt else 1), (262, 3, 1, 1), (273, 4, k, o), (277, 3, 1, 1), (278, 4, 1, 34), (279, 4, k, o + 4 * k), (339, 3, 1, 3)]
    if k == 1: F = [(t, a, z, wo if t == 273 else len(S[0]) if t == 279 else w) for t, a, z, w in F]
    return struct.pack('<2sHIH', b'II', 42, 8, len(F)) + b''.join(struct.pack('<HHII', *f) for f in F) + bytes(4) + struct.pack('<%dI' % k, *(wo + sum(map(len, S[:i])) for i in range(k))) + struct.pack('<%dI' % k, *map(len, S)) + b''.join(S)
def deckung(u):
    """the same things there: a surface and the ground beneath it, a metre a cell, the highest hit in each"""
    q = {a: (float(v), float(w)) for a, v, w in re.findall(r'SUBSET=([xy])\(([-\d.]+),([-\d.]+)\)', urllib.parse.unquote(u))}; b, h = map(int, re.search(r'SCALESIZE=x\((\d+)\),y\((\d+)\)', urllib.parse.unquote(u)).groups())
    f = math.radians(NRW[1]); k = math.cos(f); mx, my = R * math.radians(NRW[0]), R * math.log(math.tan(math.pi / 4 + f / 2)); boden = 'nw_dgm' in u; Z = []
    for j in range(h):
        for i in range(b):
            x, y = (q['x'][0] + (q['x'][1] - q['x'][0]) * (i + .5) / b - mx) * k, (q['y'][1] - (q['y'][1] - q['y'][0]) * (j + .5) / h - my) * k; z = 0
            for art, a, c, u_, v, hoch in () if boden else STEHT:
                if abs(x - a) < u_ and abs(y - c) < v if v else math.hypot(x - a, y - c) < u_: z = max(z, hoch - .1 if v else hoch * (.5 + .5 * math.sqrt(1 - ((x - a) ** 2 + (y - c) ** 2) / u_ / u_)) - .06 * hoch * zlib.crc32(b'%d %d' % (i, j)) / 2 ** 32)
            Z.append(48 + .03 * y + z)
    return tiff(b, h, Z, boden)
def relief(w, s, o, n, b, h):
    """the same as a shaded relief, light from the north west: grey 143 is level, bright rises to the south east"""
    m, ort, _ = gitter(w, s, o, n, b); d = bytearray(b'\x8f\x8f\x8f\xff' * (b * h))
    def z(x, y): return max([0] + [hoch if v else hoch * (.5 + .5 * math.sqrt(1 - ((x - a) ** 2 + (y - c) ** 2) / u / u)) for _, a, c, u, v, hoch in STEHT if (abs(x - a) < u and abs(y - c) < v if v else math.hypot(x - a, y - c) < u)])
    for j in range(h):
        for i in range(b):
            x, y = ort(i, j); q = (z(x + .7, y - .7) - z(x - .7, y + .7)) / 2
            if q: d[(j * b + i) * 4:(j * b + i) * 4 + 3] = bytes([max(0, min(255, round(143 + q * (75 if q > 0 else 95))))]) * 3
    return pnga(b, h, d)

# the federal map of waters (grund/karte/bundwasser.js): a flood plain reaches into the property in Dresden, from the south up to 8 m from its middle. Asked which areas touch a box it says
# its number, asked for a picture it paints them in one colour
FLUT = (13.7628, 51.0375)
def wasser(art, q):
    k = 1 / math.cos(math.radians(FLUT[1])); mx, my = R * math.radians(FLUT[0]), R * math.asinh(math.tan(math.radians(FLUT[1])))
    w, s, o, n = map(float, q['GEOMETRY' if art == 'identify' else 'BBOX'].split(','))
    if art == 'identify':
        da = w < mx + 300 * k and o > mx - 300 * k and s < my - 8 * k and n > my - 300 * k
        return json.dumps({'results': [{'layerId': 15, 'layerName': 'AM.Floodplain', 'displayFieldName': 'Name', 'value': '7', 'attributes': {'OBJECTID': '7', 'SHAPE': 'Polygon', 'Name': 'Null', 'thematicIdentifier': 'DESN_U-1_1', 'specialisedZoneType': 'establishedFloodplain'}}] if da else []})
    b, h = map(int, q['SIZE'].split(',')); d = bytearray()
    for j in range(h): d += (b'\xff\0\0\xff' if (n - (n - s) * (j + .5) / h - my) / k < -8 else b'\0\0\0\0') * b
    return pnga(b, h, d)

# Baden-Württemberg's own two maps of the same kind, and the picture that is all Bavaria shows of its flood plains, hatched: wherever they are asked, the southern half of the picture is a
# flood plain and all of it zone III a of a water protection area, in Bavaria the western half. They answer browsers at home only, so nothing here can be compared with the real ones
def lubw(art, q, zonen):
    if art == 'identify':
        a = [{'WSG': 'WSG-039-Musterquellen', 'ZONE': 'Zone III und IIIA', 'STATUS': 'festgesetzt'}] if zonen else [{'CODE': 'HQ100', 'BEMERKUNG_LUBW': 'Null'}]
        return json.dumps({'results': [{'layerId': 0 if zonen else 1, 'layerName': 'Zone' if zonen else 'HQ100-Gebiet', 'displayFieldName': '', 'value': '', 'attributes': {'OBJECTID': '7', 'SHAPE': 'Polygon', **p}} for p in a]})
    b, h = map(int, q['SIZE'].split(',')); return pnga(b, h, b'\0\0\0\0' * (0 if zonen else b * (h // 2)) + b'\xff\0\0\xff' * (b * (h if zonen else h - h // 2)))
def lfu(b, h): return pnga(b, h, b''.join(b'\x13\x71\xa2\xff' if i < b // 2 and ((i + j) % 8 == 0 or (i - j) % 8 == 0) else b'\0\0\0\0' for j in range(h) for i in range(b)))

# the landscape protection areas of the federal agency (grund/karte/bundnatur.js), asked where the vector tiles have none: one lies to the east of the place in Thuringia, its border runs
# down the middle of the property picked in planer_karte.py, two parcels one behind the other. Asked for the outlines in a box, or what is under the middle of a picture
AUE = (11.0276, 50.9836)
def natur(q):
    ae, an = utm(*AUE, 32); w, s, o, n = map(float, q['BBOX'].split(',')[:4]); punkt = q['REQUEST'] == 'GetFeatureInfo'
    if punkt: w, s = o, n = utm(math.degrees((w + o) / 2 / R), math.degrees(math.atan(math.sinh((s + n) / 2 / R))), 32)
    da = w < ae + 500 and o > ae + B / 2 and s < an + 300 and n > an - 300; ring = [[ae + u, an + v] for u, v in ((B / 2, -300), (500, -300), (500, 300), (B / 2, 300), (B / 2, -300))]
    return json.dumps({'type': 'FeatureCollection', 'features': [{'type': 'Feature', 'id': 7, 'geometry': None if punkt else {'type': 'Polygon', 'coordinates': [ring]}, 'properties': {'OBJECTID': 7, 'LANDNAME': 'Thüringen', 'NAME': 'Musteraue'}}] if da else []})

# the federal soil map (grund/karte/bodenkarte.js): the unit there, in its own code. Loam of a flood plain with lime in it, the ground water near
BODEN = '12 GGn, GG-AB: fo-el/ff-s; ABn: fo-u'

BERLIN = {'place_id': 3, 'osm_type': 'node', 'lat': '52.48', 'lon': '13.32', 'category': 'place', 'type': 'suburb', 'place_rank': 19, 'addresstype': 'suburb', 'name': 'Musterhain', 'display_name': 'Musterhain, Berlin, Deutschland',
    'address': {'suburb': 'Musterhain', 'city': 'Berlin', 'ISO3166-2-lvl4': 'DE-BE', 'country_code': 'de'}, 'boundingbox': ['52.4', '52.6', '13.2', '13.5']}
# development plans (grund/karte/bplan.js) the way Berlin hands them out: one in force covers what lies 5 m and more north of the property's middle, one in the making all of it. In the
# east of the town a second one in force lies south of that line, which leans
BLATT = 'https://www.berlin.de/ba-musterhain/bebauungsplaene/'
def bplaene(q):
    w, s, o, n = map(float, q['BBOX'].split(',')[:4]); x, y = (w + o) / 2, (s + n) / 2
    def plan(nr, ab, bis=300, schief=0, **p):
        R = [[x - 300, y + ab - schief], [x + 300, y + ab + schief], [x + 300, y + bis], [x - 300, y + bis]]
        return {'type': 'Feature', 'geometry': {'type': 'MultiPolygon', 'coordinates': [[R + R[:1]]]}, 'properties': {'planname': nr, 'planartname': 'Qualifizierter B-Plan', 'url_www': None, **p}}
    L = [plan('IX-7', 5, festsg_am='1968-01-19', scan_www=BLATT + 'IX-7.pdf', grund_www=BLATT + 'IX-7-grund.pdf')] if 'b_bp_fs' in q['TYPENAMES'] else [plan('4-61', -300, afs_beschl='2024-05-16')]
    if x > 390000 and 'b_bp_fs' in q['TYPENAMES']: L = [plan('V-1', 0, schief=90, festsg_am='1993-02-01', scan_www=BLATT + 'V-1.pdf'), plan('V-2', 0, -300, 90, festsg_am='1994-02-01', scan_www=BLATT + 'V-2.pdf')]
    return json.dumps({'type': 'FeatureCollection', 'features': L})

STADT = 'https://geo.stadt-muster.de/bplan/67'
def nrwplaene(q):
    """the same list as North Rhine-Westphalia hands it out: a page of GeoJSON in degrees, the plans on the machines of the towns"""
    w, s, o, n = map(float, q['BBOX'].split(',')); y = s + (n - s) * .625; R = [[w - .01, y], [o + .01, y], [o + .01, n + .01], [w - .01, n + .01]]
    return json.dumps({'type': 'FeatureCollection', 'numberMatched': 1, 'features': [{'type': 'Feature', 'geometry': {'type': 'MultiPolygon', 'coordinates': [[R + R[:1]]]}, 'properties': {'officialTitle': 'Bebauungsplan Nr. 67 - Musterstraße', 'planTypeName.code': 1000, 'planTypeName.title': 'Bebauungsplan', 'processStepGeneral.code': 4000, 'validFrom': '1965-10-29', 'officialDocument': STADT + '.pdf', 'texturl': STADT + '_Text.pdf', 'kommune': 'Musterstadt', 'nr': '67', 'planart.code': '10001'}}]})

OSM = None # what OpenStreetMap’s server says, when a test wants it to answer: [{tags, geometry} …]
def route(ctx, aus=()):
    """aus: names of services that fail: 'hoehen': the heights of what stands there; 'luftbild', 'flur', 'suche', 'karte', 'namen', 'haeuser' (the ones with roofs; 'haeuser-haengt': their tile never comes); 'luftbild-haengt': it never answers at all; 'luftbild-anders': it wants to be asked another way and says so; 'lage': the land register names no addresses; 'regen', 'wasser', 'natur', 'boden', 'bplan': the maps of heavy rain, waters, landscape protection, soil, development plans. Returns the list of what was asked: (kind, url)."""
    gefragt = Gefragt(); fotos = {}
    CORS = {'Access-Control-Allow-Origin': '*'}
    def antwort(r):
        u = r.request.url; p = urllib.parse.urlparse(u); q = {k.upper(): v[0] for k, v in urllib.parse.parse_qs(p.query).items()}
        if not p.hostname or p.hostname in ('localhost', '127.0.0.1'): return r.continue_()   # (Safari's engine asks here for blob: addresses, too)
        if 'wms_starkregen' in u:
            gefragt.append(('regen', u))
            if 'regen' in aus: return r.fulfill(status=502, body='', headers=CORS)
            if u not in fotos: fotos[u] = regen(*map(float, q['BBOX'].split(',')), int(q['WIDTH']), int(q['HEIGHT']), 'extrem' in q['LAYERS'])
            return r.fulfill(status=200, body=fotos[u], content_type='image/png', headers=CORS)
        if p.hostname == 'geoportal.bafg.de':
            art = p.path.split('/')[-1]; gefragt.append(('wasser', u))
            if 'wasser' in aus: return r.fulfill(status=503, body='', headers=CORS)
            return r.fulfill(status=200, body=wasser(art, q), content_type='image/png' if art == 'export' else 'application/json', headers=CORS)
        if p.hostname in ('rips-gdi.lubw.baden-wuerttemberg.de', 'www.lfu.bayern.de'):
            art = p.path.split('/')[-1]; gefragt.append(('wasser', u))
            if 'wasser' in aus: return r.fulfill(status=503, body='', headers=CORS)
            return r.fulfill(status=200, body=lfu(int(q['WIDTH']), int(q['HEIGHT'])) if 'lfu' in p.hostname else lubw(art, q, 'AGGR' in p.path), content_type='application/json' if art == 'identify' else 'image/png', headers=CORS)
        if p.hostname == 'geodienste.bfn.de':
            gefragt.append(('natur', u))
            if 'natur' in aus: return r.fulfill(status=503, body='', headers=CORS)
            return r.fulfill(status=200, body=natur(q), content_type='application/geo+json', headers=CORS)
        if p.hostname == 'services.bgr.de':
            gefragt.append(('boden', u))
            if 'boden' in aus: return r.fulfill(status=503, body='', headers=CORS)
            return r.fulfill(status=200, body=json.dumps({'results': [{'layerId': 0, 'layerName': 'Blattschnitt', 'attributes': {'Blattnummer': 'CC 0000'}}, {'layerId': 31, 'layerName': 'CC0000 MUSTERDORF', 'attributes': {'NRKART': '12', 'Legende': BODEN}}]}), content_type='application/json', headers=CORS)
        if p.path.endswith('/wfs/bplan') or p.hostname == 'ogc-api.nrw.de':
            gefragt.append(('bplan', u))
            if 'bplan' in aus: return r.fulfill(status=503, body='', headers=CORS)
            return r.fulfill(status=200, body=nrwplaene(q) if 'nrw' in p.hostname else bplaene(q), content_type='application/json', headers=CORS)
        if 'wms_geosn_hoehe' in u:
            punkt = q.get('REQUEST') == 'GetFeatureInfo'; schatten = q.get('LAYERS') == 'relief_dom'; gefragt.append(('hoehe-punkt' if punkt else 'relief' if schatten else 'hoehen', u))
            if 'hoehen' in aus: return r.fulfill(status=503, body='', headers=CORS)
            if punkt: return r.fulfill(status=200, body='<Felder><Feld><Name>Datum</Name><Wert>27.11. - 28.12.2024</Wert></Feld><Feld><Name>Raster.DifferenzM</Name><Wert>21,37</Wert></Feld></Felder>', content_type='text/xml', headers=CORS)
            if u not in fotos: fotos[u] = (relief if schatten else hoehen)(*map(float, q['BBOX'].split(',')), int(q['WIDTH']), int(q['HEIGHT']))
            return r.fulfill(status=200, body=fotos[u], content_type='image/png', headers=CORS)
        if p.hostname == 'www.wcs.nrw.de':
            gefragt.append(('hoehen', u))
            if 'hoehen' in aus: return r.fulfill(status=503, body='', headers=CORS)
            if u not in fotos: fotos[u] = deckung(u)
            return r.fulfill(status=200, body=fotos[u], content_type='image/tiff', headers=CORS)
        if 'wmts_basemapde' in u:
            gefragt.append(('karte', u))
            if 'karte' in aus: return r.fulfill(status=503, body='')
            if 'k' not in fotos: fotos['k'] = png(256, 256, [bytes((236, 233, 222) if i % 64 and j % 64 else (205, 200, 186)) for j in range(256) for i in [0]] and [b''.join(bytes((236, 233, 222) if i % 64 and j % 64 else (205, 200, 186)) for i in range(256)) for j in range(256)])
            return r.fulfill(status=200, body=fotos['k'], content_type='image/png', headers=CORS)
        if 'gdz_basemapde_3d_gebaeude' in u:
            # the official houses with their roofs: the list of blocks, one block, its one tile (nobody reads it: what comes is no tile)
            gefragt.append(('haeuser', u)); lat, lon, _ = (HAUS or [(51, 11, 0)])[0]; mx, my = R * math.radians(lon), R * math.log(math.tan(math.pi / 4 + math.radians(lat) / 2))
            if 'haeuser' in aus: return r.fulfill(status=503, body='', headers=CORS)
            if 'haeuser-haengt' in aus and u.endswith('.b3dm'): gefragt.offen.append(r); return
            j = {'box': [mx, my, 0, 0, 0], 'children': [{'box': [mx, my, 9000, 9000, 0, 'block/1.json']}]} if u.endswith('null.json') else {'children': [{'b': [0, 0, '7']}]}
            return r.fulfill(status=200, body=b'no tile at all' if u.endswith('.b3dm') else json.dumps({'root': j}), content_type='application/octet-stream' if u.endswith('.b3dm') else 'application/json', headers=CORS)
        if p.path.endswith('.pbf'):
            gefragt.append(('namen', u))
            if 'namen' in aus: return r.fulfill(status=503, body='', headers=CORS)
            return r.fulfill(status=200, body=vektorkachel(*map(int, p.path[:-4].split('/')[-3:])), content_type='application/x-protobuf', headers=CORS)
        if 'nominatim' in p.hostname:
            gefragt.append(('suche', u))
            if 'suche' in aus: return r.fulfill(status=503, body='', headers=CORS)
            if p.path == '/reverse': return r.fulfill(status=200, body=json.dumps(BERLIN if abs(float(q['LAT']) - 52.5) < .15 and abs(float(q['LON']) - 13.4) < .3 else ORTE[1]), content_type='application/json', headers=CORS)
            for k, L in HAEUSER.items():
                if k in q.get('Q', '').lower(): return r.fulfill(status=200, body=json.dumps(L), content_type='application/json', headers=CORS)
            return r.fulfill(status=200, body=json.dumps(ORTE if 'muster' in q.get('Q', '').lower() else []), content_type='application/json', headers=CORS)
        if q.get('REQUEST') == 'GetMap' and 'parzellarkarte' in p.path:
            gefragt.append(('parzellen', u))
            if 'flur' in aus: return r.fulfill(status=503, body='', headers=CORS)
            return r.fulfill(status=200, body=linienbild(*map(float, q['BBOX'].split(',')), int(q['WIDTH']), int(q['HEIGHT']), 'farbe' in q['LAYERS']), content_type='image/png', headers=CORS)
        if q.get('REQUEST') == 'GetFeatureInfo':
            gefragt.append(('tag', u)); return r.fulfill(status=200, body='<xml version="1.0" encoding="UTF-8">\n_featuremember_$#$Name=32_664_5649$#$Titel=n/a$#$Erstellung=02.05.2024$#$Publikation=2024-11$#$Bezug=bDOM\n', content_type='text/plain', headers=CORS)
        if q.get('REQUEST') == 'GetCapabilities':
            gefragt.append(('auskunft', u)); return r.fulfill(status=200, body=ANDERS, content_type='text/xml', headers=CORS) if 'luftbild-anders' in aus else r.fulfill(status=503, body='', headers=CORS)
        if q.get('REQUEST') == 'GetMap':
            gefragt.append(('luftbild', u))
            if 'luftbild-haengt' in aus: gefragt.offen.append(r); return
            if 'luftbild' in aus: return r.fulfill(status=200, body='<ServiceExceptionReport/>', content_type='text/xml', headers=CORS)
            if 'luftbild-anders' in aus and [q['LAYERS'], q['CRS'], q['FORMAT']] != ['dop20_neu', 'EPSG:4326', 'image/png']: return r.fulfill(status=200, body=NEIN, content_type='text/xml', headers=CORS)
            w, s, o, n = map(float, q['BBOX'].split(',')); k = 1.59
            if q['CRS'] == 'EPSG:4326': (w, o), (s, n) = ([math.radians(v) * R for v in (s, n)], [math.asinh(math.tan(math.radians(v))) * R for v in (w, o)]) # (latitude first)
            rot = 'cir' in q['LAYERS']
            key = (round(w, 1), round(n, 1), round(o, 1), q['WIDTH'], rot)
            if key not in fotos: fotos[key] = foto(w / k, s / k, o / k, n / k, int(q['WIDTH']), int(q['HEIGHT']), (150, 84, 80) if rot else (96, 124, 72))
            return r.fulfill(status=200, body=fotos[key], content_type='image/png', headers=CORS)
        if q.get('REQUEST') == 'GetFeature':
            gefragt.append(('flur', u))
            if 'flur' in aus: return r.fulfill(status=200, body='<?xml version="1.0"?><ows:ExceptionReport><ows:Exception><ows:ExceptionText>Dienst in Wartung</ows:ExceptionText></ows:Exception></ows:ExceptionReport>', content_type='text/xml', headers=CORS)
            b = [float(v) for v in q['BBOX'].split(',')[:4]]; m = re.search(r'258(\d\d)', q['BBOX']); zone = int(m.group(1)) if m else 33
            if not m: b = [*utm(b[0], b[1], zone), *utm(b[2], b[3], zone)]
            return r.fulfill(status=200, body=gml('16', zone, b, int(q['COUNT']), 'lage' in aus), content_type='text/xml', headers=CORS)
        if OSM is not None and p.path.endswith('/interpreter'):
            gefragt.append(('osm', urllib.parse.unquote_plus(r.request.post_data or ''))); return r.fulfill(status=200, body=json.dumps({'elements': OSM}), content_type='application/json', headers=CORS)
        gefragt.append(('fremd', u)); return r.abort()
    ctx.route('**/*', antwort)
    return gefragt
