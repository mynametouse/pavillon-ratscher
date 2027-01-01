#!/usr/bin/env python3
# Teaches the small net that reads an allotment from an aerial photo (viz3/src/grund/karte/schreber_netz.js; how good it is: docs/planer/schreber.md).
# What it fetches are photos and outlines of gardens people live in: they stay in the folder of --ort and never get into the repo. Only the weights do.
#   python lernen.py holen                     gardens, huts and colonies people have drawn into OpenStreetMap, gardens that are parcels of their own (land registers), the open photo of each window of 96 m
#   python lernen.py lehren                    the lessons: each drawing shifted onto its photo, gardens whose border nobody can see left out. What is a border says the net that is in use (--netz)
#   python lernen.py lernen STUNDEN [--weiter] the net (four cores that know bf16: 4.5 hours), every thousand steps kept; then its weights → netz.json, netz.bin in --ort (or --ziel)
#   python lernen.py messen [--netz ORT/netz]  the page's own way from photo to proposals with the net in use, or that one: how good on clicks nobody has learnt from, and the numbers GUT of schreber_wahl.js
#                                              fitted anew. Is it better: its two files become viz3/planer/netz/schreber.*, the numbers go into schreber_wahl.js
#   (--land SL,BE --je 20: a trial with a few windows)
# Needs numpy, pillow, torch and node. One question at a time to OpenStreetMap, three photos at a time from a service, each once. Hesse is left out: it does not want machines (robots.txt); the photos of
# Hamburg, Bremen, North Rhine-Westphalia, Saxony-Anhalt and Schleswig-Holstein do not come to a machine in a data centre.
import argparse, collections, concurrent.futures as cf, gzip, io, json, math, os, random, subprocess, sys, threading, time, urllib.parse, urllib.request, zlib
import numpy as np
from PIL import Image, ImageDraw

HIER = os.path.dirname(os.path.abspath(__file__)); NETZ = os.path.join(HIER, '../../../viz3/planer/netz/schreber')
ap = argparse.ArgumentParser(); ap.add_argument('was', choices=['holen', 'lehren', 'lernen', 'messen']); ap.add_argument('stunden', nargs='?', type=float, default=4.5); ap.add_argument('--ort', default='/tmp/schreber'); ap.add_argument('--weiter', action='store_true')
ap.add_argument('--land', help='only these states: SL,BE'); ap.add_argument('--je', type=int, default=1500, help='windows of each kind and colonies a state'); ap.add_argument('--netz', default=NETZ); ap.add_argument('--ziel', help='where the weights go, without an ending')
O = ap.parse_args(); [os.makedirs(os.path.join(O.ort, d), exist_ok=True) for d in ('osm', 'foto', 'flur')]; P = lambda n: os.path.join(O.ort, n)
GEMALT = ['BE', 'NI', 'SN', 'MV', 'BB', 'BW', 'BY', 'TH']; FLUR = ['BW', 'BE', 'BB', 'MV', 'NI', 'SL', 'SN', 'TH', 'RP']  # where gardens are drawn, where the register may be asked
if O.land: GEMALT, FLUR = [[l for l in L if l in O.land.split(',')] for L in (GEMALT, FLUR)]
W, n, h = 48, 384, 192; KERNE = os.cpu_count() or 2  # half a window in metres, its pixels, its cells of half a metre
OVERPASS = ['https://ovp.dresel.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter']; ICH = {'User-Agent': 'garden-planner-test/1.0'}

# ---------------- plane geometry ----------------
mitte = lambda X: [sum(p[a] for p in X) / len(X) for a in (0, 1)]
flaeche = lambda X: abs(sum(X[i][0] * X[(i + 1) % len(X)][1] - X[(i + 1) % len(X)][0] * X[i][1] for i in range(len(X)))) / 2
offen = lambda X: X[:-1] if len(X) > 3 and math.dist(X[0], X[-1]) < .05 else X
def drin(X, x, y):
    s = False
    for a, b in zip(X, X[-1:] + X[:-1]):
        if (a[1] > y) != (b[1] > y) and x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]: s = not s
    return s
def meter(o, la, lo): return ((lo - o[1]) * 111320 * math.cos(math.radians(o[0])), (la - o[0]) * 110574)
def grad(o, x, y): return (o[0] + y / 110574, o[1] + x / (111320 * math.cos(math.radians(o[0]))))
seite = lambda *a: subprocess.run(['node', '--no-warnings', os.path.join(HIER, 'seite.mjs'), a[0], os.path.abspath(O.ort), *map(str, a[1:])], check=True)
def verteilt(*a):  # the same on every core, a share each
    with cf.ThreadPoolExecutor(KERNE) as ex: list(ex.map(lambda t: seite(*a, f'{t}/{KERNE}'), range(KERNE)))

# ---------------- what is fetched ----------------
def frage(q, zeit=200):
    for v in range(6):
        try: return json.loads(urllib.request.urlopen(urllib.request.Request(OVERPASS[v % 2], data=urllib.parse.urlencode({'data': q}).encode(), headers=ICH), timeout=zeit).read())
        except Exception as e: print('  ', OVERPASS[v % 2].split('/')[2], repr(e)[:90], flush=True); time.sleep(8)
    return None
# whole square kilometres are kept: in one half of them one chooses, in the other one tests at the very end
def satz(o): a, b = round(o[0] * 110), round(o[1] * 70); return 'lernen' if (a * 31 + b * 17) % 7 else 'waehlen' if (a * 5 + b * 3) % 4 else 'pruefen'
def fenster():
    random.seed(7); aus = []
    for l in GEMALT:  # wherever two drawn gardens or more lie within 85 m
        R = [[(p['lat'], p['lon']) for p in e['geometry'] if p] for e in json.load(gzip.open(P(f'osm/plot_{l}.json.gz'), 'rt'))['elements'] if len(e.get('geometry') or []) >= 4]; je = collections.defaultdict(list)
        for r in R: la, lo = mitte(r); je[(round(la * 1300.9), round(lo * 1309.6 * math.cos(math.radians(round(la, 1)))))].append((la, lo))
        L = [q for q in je.values() if len(q) >= 2]; random.shuffle(L)
        for i, q in enumerate(L[:O.je]):
            o = mitte(q); X = [[meter(o, *p) for p in r] for r in R if abs(r[0][0] - o[0]) * 110574 < W + 60 and abs(meter(o, *r[0])[0]) < W + 60]; X = [r for r in X if 70 < flaeche(r) < 1000]
            if len(X) >= 2: aus.append({'land': l, 'id': f'{l}_{i:04d}', 'o': o, 'R': X, 'flur': False})
    for l in FLUR:  # colonies cut up by the register: the fullest windows first, 60 m apart
        for f in sorted(x for x in os.listdir(P('flur')) if x.startswith(l)):
            d = json.load(open(P('flur/' + f))); F = [X for X in d['F'] if drin(d['form'], *mitte(X))]; o = d['o']
            if len(F) < 5: continue
            C = np.array([mitte(X) for X in F]); K = sorted(((int((np.abs(C - [x, y]).max(1) < 32).sum()), x, y) for x in np.arange(C[:, 0].min() - 10, C[:, 0].max() + 11, 12) for y in np.arange(C[:, 1].min() - 10, C[:, 1].max() + 11, 12)), reverse=True); da = []
            for k, x, y in K:
                if k < 4 or any(abs(x - u) < 60 and abs(y - v) < 60 for u, v in da): continue
                da.append((x, y)); aus.append({'land': l, 'id': f'k{f[:-5]}_{len(da)}', 'o': grad(o, x, y), 'R': [[(p[0] - x, p[1] - y) for p in X] for X in F if max(abs(mitte(X)[0] - x), abs(mitte(X)[1] - y)) < W + 25], 'flur': True})
    for f in aus: f['satz'] = satz(f['o'])
    return aus
def fotos(U):
    TOR = collections.defaultdict(lambda: threading.Semaphore(3))
    def hol(k):
        l, u = U[k]
        if os.path.exists(P(f'foto/{k}.jpg')): return
        with TOR[l]:
            for i in range(3):
                try:
                    a = urllib.request.urlopen(urllib.request.Request(u, headers=ICH), timeout=25).read()
                    if np.asarray(Image.open(io.BytesIO(a)).convert('RGB')).std() > 10: open(P(f'foto/{k}.jpg'), 'wb').write(a)
                    return  # (an empty one: no photo there)
                except Exception: time.sleep(1 + i)
    with cf.ThreadPoolExecutor(24) as ex: list(ex.map(hol, U))
def haeuser(F):
    """the houses and huts of each window, and in how many of its gardens one is drawn"""
    F.sort(key=lambda f: (f['land'], f['o'][0])); alle = {}
    for i in range(0, len(F), 50):
        q = ''.join('way["building"]({:.6f},{:.6f},{:.6f},{:.6f});'.format(*grad(f['o'], -53, -53), *grad(f['o'], 53, 53)) for f in F[i:i + 50])
        for e in (frage(f'[out:json][timeout:120];({q});out geom;', 150) or {'elements': []})['elements']: alle[e['id']] = (e.get('tags', {}).get('building', ''), [(p['lat'], p['lon']) for p in e.get('geometry') or [] if p][:-1])
        time.sleep(1)
    L = [(t, g) for t, g in alle.values() if len(g) >= 3]; C = np.array([mitte(g) for _, g in L] or [[0, 0]])
    for f in F:
        nah = np.where((abs(C[:, 0] - f['o'][0]) * 110574 < 60) & (abs(C[:, 1] - f['o'][1]) * 111320 * math.cos(math.radians(f['o'][0])) < 60))[0] if L else []; f['H'] = [[meter(f['o'], *p) for p in L[k][1]] for k in nah if L[k][0] != 'greenhouse']; f['G'] = [[meter(f['o'], *p) for p in L[k][1]] for k in nah if L[k][0] == 'greenhouse']
        hier = [r for r in f['R'] if max(map(abs, mitte(offen(r)))) < 46]; f['voll'] = sum(any(drin(r, *mitte(X)) for X in f['H']) for r in hier) / max(1, len(hier))
def holen():
    for l in sorted({*GEMALT, *FLUR}):
        for art, q in (('plot', '"allotments"="plot"'), ('anlage', '"landuse"="allotments"')):
            if os.path.exists(P(f'osm/{art}_{l}.json.gz')) or l not in (GEMALT if art == 'plot' else FLUR): continue
            d = frage(f'[out:json][timeout:180];area["ISO3166-2"="DE-{l}"]->.a;way(area.a)[{q}];out geom;')
            if d: json.dump(d, gzip.open(P(f'osm/{art}_{l}.json.gz'), 'wt')); print(l, art, len(d['elements']), flush=True); time.sleep(2)
    with cf.ThreadPoolExecutor(4) as ex: list(ex.map(lambda l: seite('anlagen', l, O.je), [l for l in FLUR if os.path.exists(P(f'osm/anlage_{l}.json.gz'))]))
    F = fenster(); json.dump(F, open(P('fenster.json'), 'w')); seite('adressen', 'fenster.json', 'url.json'); fotos(json.load(open(P('url.json')))); F = [f for f in F if os.path.exists(P(f"foto/{f['id']}.jpg"))]; haeuser(F); json.dump(F, open(P('fenster.json'), 'w'))
    print({k: [sum(f['satz'] == k and f['flur'] == q for f in F) for q in (False, True)] for k in ('lernen', 'waehlen', 'pruefen')}, 'windows with a photo, drawn and parcels; huts in nearly every garden of', sum(f['voll'] >= .8 for f in F))

# ---------------- the lessons ----------------
def karte(L, breite=None, rand=None, S=4):  # outlines in metres → share of every cell: filled, or their lines so many metres wide
    q = Image.new('L', (h * S, h * S)); d = ImageDraw.Draw(q); pt = lambda p: ((p[0] + W) / (2 * W) * h * S, (W - p[1]) / (2 * W) * h * S)
    for r in L:
        if breite is None or rand: d.polygon([pt(p) for p in r], fill=255)
        if breite: d.line([pt(p) for p in r] + [pt(r[0])], fill=255, width=int(breite / 0.5 * S), joint='curve')
    return np.asarray(q.resize((h, h), Image.BOX), dtype=np.uint8)
def tafel(f):  # edges, insides, huts, and what is known: 1 gardens, 2 huts
    Y = np.zeros((4, h, h), np.uint8); R = [r for r in f['R'] if len(r) > 2]; Y[0] = karte(R, 1.1); Y[1] = karte(R); g = karte(R, 3, True) > 127; H = [X for X in f['H'] if 4 < flaeche(X) < 400]; Y[2] = karte(H)
    # huts are trusted in gardens that have one drawn; where nearly every garden of the window has, in all of them; where few have, nowhere. Nothing is said about glasshouses
    m = [] if f['voll'] < .4 else R if f['voll'] >= .8 else [r for r in R if any(drin(r, *mitte(X)) for X in H)]; k = (karte(m, 3, True) if f['voll'] >= .8 else karte(m)) > 127
    if f['G']: k &= karte(f['G'], 1, True) <= 20
    Y[3] = g * 1 + k * 2; return Y
def rueck(Y, K, weit=6):
    """how far do drawing and photo lie apart? → the shift (cells) at which the drawn lines run best along the borders the net sees, and how well they run there as drawn and shifted"""
    y = Y[0] / 255.; i = np.clip(Y[1] / 255. - y, 0, 1); q = K / 255.; m = weit; yy, ii = y[m:-m, m:-m], i[m:-m, m:-m]; sy, si = yy.sum() + 1, ii.sum() + 1
    A = np.array([[(Q * yy).sum() / sy - (Q * ii).sum() / si for u in range(-m, m + 1) for Q in [q[m + v:h - m + v, m + u:h - m + u]]] for v in range(-m, m + 1)]); r = np.arange(-m, m + 1); b = np.unravel_index((A - .0015 * np.hypot(r[:, None], r[None])).argmax(), A.shape)
    return (b[1] - m, b[0] - m) if A[b] - A[m, m] > .03 and A[b] > .15 else (0, 0)
def linie(K, a, b):  # the mean of the map along a line
    l = math.dist(a, b); t = np.linspace(0, 1, max(3, int(l / .4)) + 1); x = (a[0] + (b[0] - a[0]) * t + W) * 2 - .5; y = (W - (a[1] + (b[1] - a[1]) * t)) * 2 - .5; g = (x >= 0) & (y >= 0) & (x < h - 1) & (y < h - 1)
    if g.sum() < 3: return None, l
    x, y = x[g], y[g]; i, j = x.astype(int), y.astype(int); f, k = x - i, y - j; return float(((K[j, i] * (1 - f) + K[j, i + 1] * f) * (1 - k) + (K[j + 1, i] * (1 - f) + K[j + 1, i + 1] * f) * k).mean()), l
def sichtbar(K, r):
    """does anybody see the border of this garden on its photo? The whole outline, and its weakest longer side, must stand out from the inside"""
    r = offen(r); N = len(r); winkel = lambda a, b: math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]); z = lambda i: (r[(i + 1) % N][0] - r[i][0], r[(i + 1) % N][1] - r[i][1]); ecken = [i for i in range(N) if abs(winkel(z(i - 1), z(i))) > .35] or [0]; S = L = 0; schwach = 1
    for a, b in zip(ecken, ecken[1:] + [ecken[0] + N]):  # (sides that go on nearly straight are one side)
        T = [linie(K, r[i % N], r[(i + 1) % N]) for i in range(a, b)]; T = [t for t in T if t[0] is not None]; l = sum(t[1] for t in T); s = sum(t[0] * t[1] for t in T); S += s; L += l
        if l > 4: schwach = min(schwach, s / l)
    q = Image.new('L', (h, h)); ImageDraw.Draw(q).polygon([((x + W) * 2, (W - y) * 2) for x, y in r], fill=1); g = np.asarray(q) > 0; k = np.zeros_like(g); k[3:-3, 3:-3] = g[3:-3, 3:-3] & g[:-6, 3:-3] & g[6:, 3:-3] & g[3:-3, :-6] & g[3:-3, 6:]; i = float(K[k].mean()) if k.sum() > 20 else .2
    return L and S / L - i > .07 and schwach - i > -.04
def lade(f): return np.asarray(Image.open(P(f"foto/{f['id']}.jpg")).convert('RGB').resize((n, n), Image.BILINEAR))
def lehren():
    F = [f for f in json.load(open(P('fenster.json'))) if f['satz'] == 'lernen']
    with open(P('lernen.rgb'), 'wb') as z: [z.write(lade(f).tobytes()) for f in F]
    verteilt('blick', 'lernen.rgb', os.path.abspath(O.netz), 'blick'); K = np.zeros((len(F), h, h), np.uint8)
    for t in range(KERNE): K[t::KERNE] = np.fromfile(P(f'blick_{t}.bin'), np.uint8).reshape(-1, h, h)
    aus, wo, alle = [], [], 0
    for i, f in enumerate(F):
        u, v = rueck(tafel(f), K[i]); s = lambda X: [(p[0] + u / 2, p[1] - v / 2) for p in X]; R = [s(r) for r in f['R'] if len(r) > 2]; gut = [r for r in R if sichtbar(K[i] / 255., r)]; alle += len(R)
        if len(gut) > 1: aus.append({**f, 'R': gut, 'H': [s(X) for X in f['H']], 'G': [s(X) for X in f['G']]}); wo.append(i)
    Q = np.memmap(P('lernen.rgb'), np.uint8, 'r', shape=(len(F), n, n, 3)); B = np.lib.format.open_memmap(P('lektion_b.npy'), 'w+', np.uint8, (len(aus), n, n, 3))
    for k, i in enumerate(wo): B[k] = Q[i]
    B.flush(); np.save(P('lektion_y.npy'), np.stack([tafel(f) for f in aus])); json.dump([{k: f[k] for k in ('flur', 'land', 'id', 'R')} for f in aus], open(P('lektion.json'), 'w')); print(len(F), '→', len(aus), 'windows,', alle, '→', sum(len(f['R']) for f in aus), 'gardens whose border one can see')

# ---------------- how good it is ----------------
def klicks(name, je=7):
    """somebody clicks into a garden, not always into its middle: up to seven a window (five into parcels), always the same places; 96 m of photo round each"""
    J = []; z = open(P(name + '.rgb'), 'wb')
    for f in json.load(open(P('fenster.json'))):
        if f['satz'] != name: continue
        B = Image.fromarray(lade(f)); k = 0
        for id_, r in sorted(enumerate(f['R']), key=lambda q: (q[0] * 7919 + 13) % 1009):
            if not 90 <= flaeche(r) <= 900 or any(abs(v) > W - 3 for p in r for v in p) or k >= (5 if f['flur'] else je): continue
            k += 1; c = mitte(r); e = r[id_ % len(r)]; x = c[0] + (e[0] - c[0]) * .5 * ((id_ * 7919 + 13) % 1009) / 1009; y = c[1] + (e[1] - c[1]) * .5 * ((id_ * 104729 + 7) % 1013) / 1013; um = lambda X: [[round(p[0] - x, 3), round(p[1] - y, 3)] for p in offen(X)]
            a = np.asarray(B.transform((n, n), Image.AFFINE, (1, 0, x * 4, 0, 1, -y * 4), Image.BILINEAR)); m = np.asarray(Image.new('L', (n, n), 255).transform((n, n), Image.AFFINE, (1, 0, x * 4, 0, 1, -y * 4)))  # (beyond the window: the mean colour)
            a = np.where(m[..., None] > 0, a, np.asarray(B).mean((0, 1)).astype(np.uint8)); z.write(a.tobytes()); J.append({'f': f['id'], 'P': um(r), 'H': [um(X) for X in f['H']], 'G': [um(X) for X in f['G']], 'voll': 0 if f['flur'] else f['voll']})
    json.dump(J, open(P(name + '.json'), 'w')); return len(J)
def raster(X, d=.5, N=288):
    X = np.array(X); g = (np.arange(N) + .5) * d; gx, gy = np.meshgrid(g, g); s = np.zeros((N, N), bool)
    for a, b in zip(X, np.roll(X, -1, 0)):
        if a[1] != b[1]: s ^= ((a[1] > gy) != (b[1] > gy)) & (gx < (b[0] - a[0]) * (gy - a[1]) / (b[1] - a[1]) + a[0])
    return s
def zaehle(Z, p, name, viele):
    """the best first, and of two that mean the same garden only one, four at most: how many of them cover the drawn garden"""
    je = collections.defaultdict(list); [je[z['i']].append(k) for k, z in enumerate(Z)]; E = np.zeros((viele, 3)); ecken = collections.Counter()
    for c, L in je.items():
        V = []
        for k in sorted(L, key=lambda k: -p[k]):
            r = raster(Z[k]['P'])
            if all((r & q).sum() < .72 * (r | q).sum() for _, q in V): V.append((k, r))
            if len(V) == 4: break
        g = [Z[k]['gut'] for k, _ in V]; E[c] = g[0], max(g[:2]), max(g); ecken[len(Z[V[0][0]]['P'])] += 1
    print(f'{name}: {viele} clicks;', ' | '.join(f'{was} {E[:, k].mean():.3f} in common, over 0.6/0.7/0.8: ' + '/'.join(f'{(E[:, k] > v).mean():.0%}' for v in (.6, .7, .8)) for k, was in enumerate(('first', 'one of two', 'one of four'))), '| corners', dict(sorted(ecken.items())))
def messen():
    marken = lambda Z: (lambda M: np.concatenate([np.ones((len(M), 1)), M, M ** 2], 1))(np.array([z['m'] for z in Z])); G = json.loads(subprocess.run(['node', '--input-type=module', '-e', f"import {{ SCHREBERWAHL }} from '{HIER}/../../../viz3/src/grund/karte/schreber_wahl.js'; console.log(JSON.stringify(SCHREBERWAHL.GUT))"], capture_output=True, text=True, check=True).stdout); neu = None
    for name in ('waehlen', 'pruefen'):
        viele = klicks(name)
        if not viele: print(name, 'has no click'); continue
        verteilt('kette', name, os.path.abspath(O.netz), name + '_e'); D = [json.load(open(P(f'{name}_e_{t}.json'))) for t in range(KERNE)]; Z = [z for d in D for z in d['Z']]; H = [q for d in D for q in d['H']]; X = marken(Z); zaehle(Z, X @ G, name + ', in the order of the page', viele)
        if name == 'waehlen':  # ridge regression from the marks of an outline and their squares to how much of the garden it covers; on windows it has not seen (ten parts), then on all
            y = np.array([z['gut'] for z in Z]); f = np.array([zlib.crc32(z['f'].encode()) % 10 for z in Z]); m, s = X[:, 1:].mean(0), X[:, 1:].std(0) + 1e-9; Q = np.concatenate([X[:, :1], (X[:, 1:] - m) / s], 1); E = np.eye(Q.shape[1]) * 100; E[0, 0] = 0; loes = lambda a: np.linalg.solve(Q[a].T @ Q[a] + E, Q[a].T @ y[a]); p = np.zeros(len(y))
            for t in range(10): p[f == t] = Q[f == t] @ loes(f != t)
            zaehle(Z, p, name + ', fitted anew', viele); w = loes(y > -1); neu = np.concatenate([[w[0] - (w[1:] * m / s).sum()], w[1:] / s]); print('GUT =', [float(f'{v:.4g}') for v in neu])
        elif neu is not None: zaehle(Z, X @ neu, name + ', fitted anew', viele)
        hat = [q['best'] for q in H if q['hat']]; S = [d for q in H for d in q['D']]; print('  huts:', len(hat), 'drawn, found over 0.4/0.5 in common', '/'.join(f'{np.mean(np.array(hat or [0]) > v):.0%}' for v in (.4, .5)), '| right of those it is so sure of:', {a: f'{np.mean([ok for s, ok in S if a <= s < a + .1] or [0]):.0%}' for a in (.7, .8, .9)}, '|', round(np.mean([d['ms'] for d in D])), 'ms a click')

if O.was == 'holen': holen()
elif O.was == 'lehren': lehren()
elif O.was == 'messen': messen()
else:
    sys.path.insert(0, HIER); import netz; netz.lerne(P, O.stunden, O.weiter); netz.ablege(P('netz.pt'), O.ziel or P('netz'))
