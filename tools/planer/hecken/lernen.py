#!/usr/bin/env python3
# Teaches the small net that sees hedges on aerial photos (viz3/src/grund/baeume/hecken_netz.js, how good it is: docs/planer/hecken.md).
# What it fetches are photos, heights and outlines of places where people live: they stay in the folder of --ort and never get into the repo. Only the weights do.
#   python lernen.py holen                     windows of 96 m round hedges that somebody has drawn, in ten states: the photo, Saxony's laser heights, what OpenStreetMap has there
#   python lernen.py lehren                    the lessons: for every half metre hedge | none | nobody knows. Every eighth cell of 2 km is kept for the test
#   python lernen.py gaerten                   the test: gardens (parcels of 200 to 3,000 m² from the land register) in windows the net never sees; then node messen.mjs
#   (--land SN,SL --je 30: a trial with a few windows)
#   python lernen.py lernen MINUTES [--von X]  the net (four cores: about an hour in all), then viz3/planer/netz/hecken.json and .bin
# Needs numpy, scipy, pillow and torch. Hesse is left out: its service does not want machines (robots.txt); the photos of Hamburg, Bremen, North Rhine-Westphalia, Saxony-Anhalt and
# Schleswig-Holstein do not come to a machine in a data centre.
import argparse, collections, concurrent.futures as cf, io, json, math, os, pickle, queue, random, ssl, subprocess, time, urllib.parse, urllib.request
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd

HIER = os.path.dirname(os.path.abspath(__file__)); ZIEL = os.path.join(HIER, '../../../viz3/planer/netz/hecken')
ap = argparse.ArgumentParser(); ap.add_argument('was', choices=['holen', 'lehren', 'gaerten', 'lernen']); ap.add_argument('minuten', nargs='?', type=float, default=40); ap.add_argument('--ort', default='/tmp/hecken'); ap.add_argument('--von'); ap.add_argument('--name', default='hecken')
ap.add_argument('--land', help='only these states: SN,SL'); ap.add_argument('--je', type=int, help='windows a state, for a trial'); O = ap.parse_args(); os.makedirs(O.ort, exist_ok=True); P = lambda n: os.path.join(O.ort, n)
W, M = 48, 0.25; N = int(2 * W / M); HALB = N // 2  # half a window in metres, a pixel, pixels, cells of half a metre

# ---------------- the services (the same as the planner's: karte/luftbild.js, karte/oberflaeche.js) ----------------
FOTO = {
    'SN': ('https://geodienste.sachsen.de/wms_geosn_dop-rgb/guest', 'sn_dop_020'), 'TH': ('https://www.geoproxy.geoportal-th.de/geoproxy/services/DOP', 'th_dop'), 'BB': ('https://isk.geobasis-bb.de/mapproxy/dop20c/service/wms', 'bebb_dop20c'),
    'BE': ('https://gdi.berlin.de/services/wms/oi_dop2026', 'OI.OrthoimageCoverage'), 'MV': ('https://www.geodaten-mv.de/dienste/adv_dop', 'mv_dop'), 'SL': ('https://geoportal.saarland.de/freewms/truedop', 'sl_dop20_rgb'),
    'RP': ('https://geo4.service24.rlp.de/wms/rp_dop20.fcgi', 'rp_dop20'), 'NI': ('https://opendata.lgln.niedersachsen.de/doorman/noauth/dop_wms', 'ni_dop20'), 'BW': ('https://owsproxy.lgl-bw.de/owsproxy/ows/WMS_LGL-BW_ATKIS_DOP_20_C', 'IMAGES_DOP_20_RGB'),
    'BY': ('https://geoservices.bayern.de/od/wms/dop/v1/dop20', 'by_dop20c'),
}
WIEVIEL = {'SN': 1000, 'TH': 300, 'BB': 350, 'BE': 250, 'MV': 250, 'SL': 200, 'RP': 300, 'NI': 350, 'BW': 300, 'BY': 350}
if O.land: FOTO = {k: v for k, v in FOTO.items() if k in O.land.split(',')}
HOEHE = ('https://geodienste.sachsen.de/wms_geosn_hoehe/guest', 'hoehendifferenz')  # surface less ground, 25 cm, as a ladder of colours from -1.5 to 15 m
STUFEN = '0:0b2c7a 30:17708c 45:1d9495 49:1f9891 55:1f9e8a 65:1aab7b 77:13bb5f 87:0cc83f 98:04d613 102:00db00 118:48e600 137:a7f400 153:ffff00 176:f7d109 203:eea213 223:dd7b25 240:cf6232 255:c2523c'
_S = [(int(s.split(':')[0]), *[int(s.split(':')[1][i:i + 2], 16) for i in (0, 2, 4)]) for s in STUFEN.split()]
LEITER = np.array([[np.interp(k, [a[0] for a in _S], [a[c] for a in _S]) for c in (1, 2, 3)] for k in range(256)], np.float32)
KARTEN = queue.Queue(); [KARTEN.put(s) for s in ('https://ovp.dresel.systems/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter')]
TLS = ssl.create_default_context(cafile=os.environ.get('SSL_CERT_FILE'))

def lies(u, zeit=40, data=None):
    return urllib.request.urlopen(urllib.request.Request(u, data=data, headers={'User-Agent': 'Mozilla/5.0 Gartenplaner-Test'}), timeout=zeit, context=TLS).read()
def frage(q, zeit=280):
    for v in range(8):
        s = KARTEN.get()
        try: d = json.loads(lies(s, zeit, urllib.parse.urlencode({'data': q}).encode())); KARTEN.put(s); return d
        except Exception: time.sleep(5 + 5 * v); KARTEN.put(s)
def wms(url, ebene, lat, lon, fmt, mehr='', N=N):
    k = 1 / math.cos(math.radians(lat)); x = 6378137 * math.radians(lon); y = 6378137 * math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)); b = (x - W * k, y - W * k, x + W * k, y + W * k)
    return Image.open(io.BytesIO(lies(f'{url}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS={ebene}&STYLES=&CRS=EPSG:3857&BBOX={",".join(f"{v:.3f}" for v in b)}&WIDTH={N}&HEIGHT={N}&FORMAT={fmt}{mehr}')))
def hoehen(lat, lon):
    i = np.asarray(wms(*HOEHE, lat, lon, 'image/png', '&TRANSPARENT=TRUE').convert('RGBA')).astype(np.float32); d = ((i[:, :, None, :3] - LEITER[None, None]) ** 2).sum(-1)
    H = -1.5 + d.argmin(-1) * 16.5 / 255; H[(d.min(-1) > 13) | (i[:, :, 3] < 255)] = np.nan; return H.astype(np.float32)

# ---------------- windows ----------------
getestet = lambda f: (f['zelle'][0] * 7 + f['zelle'][1] * 13) % 8 == 0  # kept for the test, whole cells of 2 km
def orte(land, L, n):
    """n places near drawn hedges (every fifth one beside them), three at most in a cell of 2 km, with all hedges drawn there in metres round the middle"""
    rnd = random.Random(f'{land}7'); Z = collections.defaultdict(list)
    for i, (g, _) in enumerate(L):
        if len(g) > 1: m = g[len(g) // 2]; Z[(round(m[0] * 1000), round(m[1] * 640))].append((i, m))
    gut = [z for z, q in Z.items() if len(q) >= (2 if land in ('BE', 'SL') else 3)]; rnd.shuffle(gut); aus, dort = [], collections.Counter()
    for z in gut:
        zelle = (z[0] // 18, z[1] // 18)
        if dort[zelle] >= 3: continue
        dort[zelle] += 1; la, lo = rnd.choice(Z[z])[1]; a = rnd.random() * 6.283; d = rnd.uniform(0, 25) if len(aus) % 5 else rnd.uniform(120, 350); f = {'land': land, 'lat': la + d * math.sin(a) / 110574, 'lon': lo + d * math.cos(a) / 111320 / math.cos(math.radians(la)), 'zelle': zelle, 'karte': []}
        zz = (round(f['lat'] * 1000), round(f['lon'] * 640)); nah = {i for a in range(-3, 4) for b in range(-3, 4) for i, _ in Z.get((zz[0] + a, zz[1] + b), [])}
        for i in nah: leg(f, {'barrier': 'hedge', **({'area': 'yes'} if L[i][1] else {})}, L[i][0])
        aus.append(f)
        if len(aus) >= n: break
    return aus
def leg(f, t, g):
    c = math.cos(math.radians(f['lat'])); X = [((lo - f['lon']) * 111320 * c, (la - f['lat']) * 110574) for la, lo in g]
    if X and min(x for x, _ in X) < W + 6 and max(x for x, _ in X) > -W - 6 and min(y for _, y in X) < W + 6 and max(y for _, y in X) > -W - 6: f['karte'].append((t, X))
def dazu(T):
    """houses, roads, other fences, fields and water of forty windows at once: where surely no hedge is"""
    q = ''
    for f in T:
        dl = (W + 6) / 110574; dn = (W + 6) / 111320 / math.cos(math.radians(f['lat'])); b = f"({f['lat'] - dl:.6f},{f['lon'] - dn:.6f},{f['lat'] + dl:.6f},{f['lon'] + dn:.6f})"; q += f'way{b}[building];way{b}[highway];way{b}[barrier][barrier!=hedge];way{b}[landuse~"^(farmland|meadow)$"];way{b}[natural=water];'
    for e in (frage(f'[out:json][timeout:100];({q});out geom;', 120) or {'elements': []})['elements']:
        for f in T: leg(f, {k: v for k, v in e.get('tags', {}).items() if k in ('barrier', 'building', 'highway', 'natural', 'landuse')}, [(p['lat'], p['lon']) for p in e.get('geometry') or [] if p])
def bild(f):
    for _ in range(2):
        try:
            f['bild'] = np.asarray(wms(*FOTO[f['land']], f['lat'], f['lon'], 'image/jpeg').convert('RGB'))
            if f['land'] == 'SN': f['H'] = hoehen(f['lat'], f['lon'])
            return f['bild'].std() > 12
        except Exception: time.sleep(1)
    return False
def holen(land):
    if os.path.exists(P(land + '.pkl')): return
    d = frage(f'[out:json][timeout:280];area["ISO3166-2"="DE-{land}"]->.a;way(area.a)["barrier"="hedge"];out tags geom qt;'); F = orte(land, [([(p['lat'], p['lon']) for p in e['geometry'] if p], e.get('tags', {}).get('area') == 'yes') for e in d['elements'] if e.get('geometry')], O.je or WIEVIEL[land])
    if land != 'SN': [dazu(F[i:i + 40]) for i in range(0, len(F), 40)]
    with cf.ThreadPoolExecutor(6) as ex: F = [f for f, o in zip(F, ex.map(bild, F)) if o]
    pickle.dump(F, open(P(land + '.pkl'), 'wb')); print(land, len(F), 'windows', flush=True)

# ---------------- lessons ----------------
klein = lambda a: a.reshape(HALB, 2, HALB, 2).mean((1, 3)).astype(np.float32)
def scheibe(r): y, x = np.mgrid[-math.ceil(r):math.ceil(r) + 1, -math.ceil(r):math.ceil(r) + 1]; return x * x + y * y <= r * r
def male(L, breite=None, n=HALB):
    """lines so many metres wide, or areas, as a share of every cell"""
    b = Image.new('L', (n * 2, n * 2)); z = ImageDraw.Draw(b); q = 2 * n / (2 * W); pt = lambda p: ((p[0] + W) * q, (W - p[1]) * q)
    for X in L:
        if breite is None and len(X) > 2: z.polygon([pt(p) for p in X], fill=255)
        elif breite and len(X) > 1: z.line([pt(p) for p in X], fill=255, width=max(1, round(breite * q)), joint='curve')
    return np.asarray(b.resize((n, n), Image.BOX), np.float32) / 255
# --- Saxony: a hedge is a solid band in the laser's heights, as high all along over 6 m, with low ground on both sides. 24 directions, six widths
RICHTUNGEN, FELD = 24, 544; _DREH = {}
def dreh(t):
    if t not in _DREH:
        c, s = math.cos(t * math.pi / RICHTUNGEN), math.sin(t * math.pi / RICHTUNGEN); j, i = np.mgrid[0:FELD, 0:FELD].astype(np.float32); a, b = i - FELD / 2 + .5, j - FELD / 2 + .5; x = np.floor(a * c - b * s + N / 2).astype(int); y = np.floor(a * s + b * c + N / 2).astype(int); ok = (x >= 0) & (y >= 0) & (x < N) & (y < N)
        jj, ii = np.mgrid[0:N, 0:N].astype(np.float32); u, v = ii - N / 2 + .5, jj - N / 2 + .5; _DREH[t] = (np.where(ok, y * N + x, N * N), np.clip(np.floor(-u * s + v * c + FELD / 2), 0, FELD - 1).astype(int) * FELD + np.clip(np.floor(u * c + v * s + FELD / 2), 0, FELD - 1).astype(int))
    return _DREH[t]
def lauf(A, n): c = np.cumsum(np.pad(A, ((0, 0), (1, 0))), 1, dtype=np.float32); o = np.zeros_like(A, np.float32); o[:, n // 2:n // 2 + A.shape[1] - n + 1] = (c[:, n:] - c[:, :-n]) / n; return o
def baender(X, lang=24):
    F = np.append(np.minimum(X, 9).ravel(), 99).astype(np.float32); aus = np.zeros(N * N, bool)
    for t in range(RICHTUNGEN):
        hin, her = dreh(t); R = F[hin]; Rn = [np.roll(R, k, 0) for k in range(-10, 11)]; g = lambda o: Rn[o + 10]
        for n in (3, 5, 7, 9, 11, 13):  # cells wide
            r = n // 2; innen = [g(o) for o in range(-(r - 1 if r > 1 else r), (r if r > 1 else r + 1))]; lo = np.minimum.reduce(innen); hi = np.maximum.reduce(innen); Hc = g(0) if r < 2 else (g(-1) + g(0) + g(1)) / 3
            fest = ((lo > .55) & (hi < 4.7) & (hi - lo < np.maximum(.6, .4 * Hc))).astype(np.float32); f = lauf(fest, lang)
            if not (f > .88).any(): continue
            un = np.maximum(.3, .4 * Hc); l, q = (lauf((np.minimum(g(v * (r + 2)), g(v * (r + (3 if r < 6 else 2)))) < un).astype(np.float32), lang) for v in (-1, 1)); m = lauf(Hc, lang); v = np.sqrt(np.maximum(0, lauf(Hc * Hc, lang) - m * m))
            gut = (f > .88) & (np.minimum(l, q) > .45) & (l + q > 1.45) & (v < np.maximum(.3, .2 * m)) & (m > .75) & (m < 4.2)
            if gut.any(): aus |= nd.maximum_filter(nd.maximum_filter(gut, (1, lang)) & (fest > 0), (n, 1)).ravel()[her].ravel()
    J = aus.reshape(N, N) & (X > .5) & (X < 4.9); L, k = nd.label(J, np.ones((3, 3))); return J & (np.bincount(L.ravel(), minlength=k + 1)[L] >= 48)
def eben(X):
    """what a plane through 3 × 3 cells leaves: a flat roof next to nothing, leaves some centimetres"""
    m = nd.uniform_filter(X, 3); q = nd.uniform_filter(X * X, 3); y, x = np.mgrid[-1:2, -1:2]; return np.sqrt(np.maximum(0, q - m * m - (nd.correlate(X, x / 6.) ** 2 + nd.correlate(X, y / 6.) ** 2) * 2 / 3))
def aus_hoehen(f):
    """→ hedge, woody plants (shares of a cell), and where each of the two is known"""
    X = np.nan_to_num(f['H']); B = f['bild'].astype(np.float32); ja = baender(X); V = X > .45; breit = nd.binary_opening(np.pad(X > .55, 8, mode='edge'), scheibe(7.2))[8:-8, 8:-8]; r3 = eben(X); kern = nd.binary_erosion(ja, np.ones((3, 3))); offen = np.zeros_like(V); L, _ = nd.label(ja, np.ones((3, 3)))
    for i, s in enumerate(nd.find_objects(L), 1):  # neither flat roofs nor panels nor white and blue things
        q = L[s] == i; e = q & kern[s]; e = e if e.sum() > 6 else q; r2, r1 = np.median(r3[s][e]), np.quantile(r3[s][e], .25); p = np.median(B[s][q], 0); gr = p[1] - (p[0] + p[2]) / 2
        if r2 < .03 or (r1 < .021 and gr < 4) or (p[2] > p[0] + 9 and p[2] > p[1] + 2 and r2 < .06) or p.min() > 165: ja[s] &= ~q; offen[s] |= q & (gr > 5)
    fest = V & (X < 4.6) & ~ja; L, _ = nd.label(nd.binary_opening(fest, np.ones((3, 3))), np.ones((3, 3))); D = nd.distance_transform_edt(np.pad(fest, 1))[1:-1, 1:-1]; nein = np.zeros_like(V)
    for i, s in enumerate(nd.find_objects(L), 1):  # as long as wide: a bush, a table, a car
        q = L[s] == i; a = q.sum()
        if a >= 20: nein[s] |= q & (a / max(1, 4 * D[s][q].mean() - 1) ** 2 < 2.6)
    m = nd.uniform_filter(X, 5); gy, gx = np.gradient(m); rauh = nd.uniform_filter((np.sqrt(np.maximum(0, nd.uniform_filter(X * X, 5) - m * m - 2 * np.hypot(gx, gy) ** 2)) > .16).astype(np.float32), 7) > .45
    hoch = X > 1; dach = hoch & ~rauh & nd.binary_dilation(breit, scheibe(1.5)); unter = nd.uniform_filter((X > 5).astype(np.float32), 9) > .12; holz = (hoch & ~dach & (rauh | nein)) | ja; nein |= V & (nd.uniform_filter((r3 < .035).astype(np.float32), 5) > .6) & ~ja & ~offen
    H1 = klein(ja.astype(np.float32)); G1 = klein(holz.astype(np.float32)); kH = (klein((V & ~ja & ~nein & ~dach & ~(X > 5) & ~unter | offen).astype(np.float32)) < .3) | (H1 > .4); kG = klein((hoch & ~holz & ~dach).astype(np.float32)) < .3
    # low things are nobody's; a drawn hedge that the laser has met is one, however low or thin, and one it has not met is nobody's
    kH &= ~((klein(((X > .2) & (X <= .5)).astype(np.float32)) > .25) & (H1 <= .4)); L = [x for t, x in f['karte'] if t.get('barrier') == 'hedge']
    if L:
        da = nd.binary_opening(np.pad((X > .35) & (X < 4.6) & (male(L, 2, N) > .5), 1), np.ones((2, 2)))[1:-1, 1:-1]; g, n = nd.label(da, np.ones((3, 3))); J = klein((da & (np.bincount(g.ravel(), minlength=n + 1)[g] >= 14)).astype(np.float32)); H1 = np.maximum(H1, J); kH = (kH & ~(klein((male(L, 5, N) > .5).astype(np.float32)) > .3)) | (H1 > .4)
    return np.stack([H1, np.maximum(G1, H1), kH, kG]).astype(np.float16)
# --- elsewhere: the middle of the drawn hedges, and how sure "none" is: not at all beside one, a little where nobody may have drawn it, wholly on roads, roofs, fields and water
STRASSE = {'motorway': 9, 'trunk': 8, 'primary': 6, 'secondary': 5.5, 'tertiary': 5, 'residential': 4, 'unclassified': 4, 'living_street': 4, 'service': 2.5, 'footway': 1, 'path': .8, 'track': 2, 'cycleway': 1.2}
def aus_linien(f):
    K = f['karte']; he = [x for t, x in K if t.get('barrier') == 'hedge']; fl = [x for t, x in K if t.get('barrier') == 'hedge' and len(x) > 3 and x[0] == x[-1] and t.get('area') == 'yes']; mitte = np.maximum(male([x for x in he if x not in fl], 1.0), male(fl)); nah = np.maximum(male(he, 5.0), nd.maximum_filter(male(fl), 5)) > 0
    sicher = nd.minimum_filter(male([x for t, x in K if 'building' in t]), 5) > .9
    for t, x in K: sicher |= t.get('highway') in STRASSE and male([x], STRASSE.get(t.get('highway'), 1)) > .5
    sicher |= nd.minimum_filter(male([x for t, x in K if t.get('landuse') in ('farmland', 'meadow') or t.get('natural') == 'water']), 11) > .9; n = np.where(sicher, 1.0, .25); n[nah] = 0; return np.stack([mitte, n]).astype(np.float16)
def lehren():
    D = {k: {'x': [], 'y': [], 'land': [], 'wo': []} for k in ('sn', 'sn_test', 'os', 'os_test')}
    with cf.ProcessPoolExecutor() as ex:
        for l in FOTO:
            if not os.path.exists(P(l + '.pkl')): continue
            F = pickle.load(open(P(l + '.pkl'), 'rb'))
            for f, y in zip(F, ex.map(aus_hoehen if l == 'SN' else aus_linien, F, chunksize=8)): q = D[('sn' if l == 'SN' else 'os') + ('_test' if getestet(f) else '')]; q['x'].append(f['bild']); q['y'].append(y); q['land'].append(l); q['wo'].append((f['lat'], f['lon']))
            print(l, len(F), flush=True)
    for k, q in D.items(): q['x'], q['y'] = (np.stack(q['x']), np.stack(q['y'])) if q['x'] else (np.zeros((0, N, N, 3), np.uint8), np.zeros((0, 4 if k[:2] == 'sn' else 2, HALB, HALB), np.float32))  # (a trial may have none)
    pickle.dump(D, open(P('lektionen.pkl'), 'wb'), protocol=4); print({k: len(q['x']) for k, q in D.items()})

# ---------------- the test: whole gardens, side by side ----------------
def gaerten():
    """for messen.mjs: the photo as the planner loads it (20 cm), the houses, what is true: 0 none, 1 hedge, 2 nobody knows (Saxony, by the laser), or the drawn hedges"""
    for l in FOTO:
        if not os.path.exists(P(l + '.pkl')): continue
        F = [f for f in pickle.load(open(P(l + '.pkl'), 'rb')) if getestet(f)]; json.dump([[f['lat'], f['lon']] for f in F], open(P(f'orte_{l}.json'), 'w')); subprocess.run(['node', os.path.join(HIER, 'messen.mjs'), 'flur', O.ort, l], check=True); aus = []
        for i, (f, g) in enumerate(zip(F, json.load(open(P(f'flur_{l}.json'))))):
            if not g: continue
            try: b = wms(*FOTO[l], f['lat'], f['lon'], 'image/jpeg', N=480).convert('RGBA')
            except Exception: continue
            open(P(f'{l}{i:03d}.rgba'), 'wb').write(b.tobytes()); q = {'i': i, 'g': g, 'h': [x for t, x in f['karte'] if 'building' in t]}
            if l == 'SN': y = aus_hoehen(f); open(P(f'{l}{i:03d}.w'), 'wb').write(np.where(y[0] > .4, 1, np.where(y[2] > .5, 0, 2)).astype(np.uint8).tobytes())
            else: q['hecken'] = [x for t, x in f['karte'] if t.get('barrier') == 'hedge']
            aus.append(q)
        json.dump(aus, open(P(f'gaerten_{l}.json'), 'w')); print(l, sum(len(q['g']) for q in aus), 'gardens', flush=True)

if O.was == 'holen':
    with cf.ThreadPoolExecutor(3) as ex: list(ex.map(holen, FOTO))
elif O.was == 'lehren': lehren()
elif O.was == 'gaerten': gaerten()
else: import netz; netz.lerne(P, O.minuten, O.von, O.name, P(O.name) if O.land or O.je else ZIEL)  # (a trial does not touch the net that is in use)
