# step 3, python tools/planer/auge/lehren.py alle: what each half metre of a window can be, from infrared, heights and the official map → lehre.npz (X: photo 384², Y: bits 192²)
#   1 paved  2 roof  4 lawn and low plants  8 tree, bush, hedge  16 bare soil  32 water;  several bits: one of these; 0: nobody knows
import json, os, sys, math, time, numpy as np, multiprocessing as mp
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from fotos import utm, D
N, M = 384, 192; PFL, DACH, RAS, BAUM, ERDE, WAS = 1, 2, 4, 8, 16, 32; R_ERDE = 6378137
ST = '0:0b2c7a 30:17708c 45:1d9495 49:1f9891 55:1f9e8a 65:1aab7b 77:13bb5f 87:0cc83f 98:04d613 102:00db00 118:48e600 137:a7f400 153:ffff00 176:f7d109 203:eea213 223:dd7b25 240:cf6232 255:c2523c'
S_ = [(int(s.split(':')[0]), *[int(s.split(':')[1][i:i + 2], 16) for i in (0, 2, 4)]) for s in ST.split()]; LE = np.array([[np.interp(k, [a[0] for a in S_], [a[c] for a in S_]) for c in (1, 2, 3)] for k in range(256)], np.float32)
g = np.arange(64) * 4 + 2; G3 = np.stack(np.meshgrid(g, g, g, indexing='ij'), -1).reshape(-1, 3).astype(np.float32); LUT = np.empty(len(G3), np.float32)
for i in range(0, len(G3), 8192): d = ((G3[i:i + 8192, None] - LE[None]) ** 2).sum(-1); q = -1.5 + d.argmin(-1) * 16.5 / 255; q[d.min(-1) > 60] = np.nan; LUT[i:i + 8192] = q
ACHSE = (np.arange(M) + 0.5) / 2 - 48
MITTE = {'SN': -0.05, 'SL': 0.02, 'MV': 0.02, 'TH': 0.0, 'BY': -0.04}
FELD = {'acker'}; GRUEN = {'wiese', 'wald', 'gehoelz', 'park', 'friedhof', 'obst', 'garten', 'heide', 'moor', 'wein'}
def px(P, k=2): return [((x + 48) * k, (48 - y) * k) for x, y in P]
def flaeche(Ls, zieh=0.0):   # polygons → mask of half metres, grown or shrunk by metres
    b = Image.new('L', (M * 2, M * 2)); z = ImageDraw.Draw(b)
    for P in Ls: z.polygon(px(P, 4), fill=255)
    m = np.asarray(b) > 0
    if zieh: e = nd.distance_transform_edt(~m if zieh > 0 else m) / 4; m = e <= zieh if zieh > 0 else e > -zieh
    return m.reshape(M, 2, M, 2).mean((1, 3)) > 0.5
def block(a, f=np.mean): return f(a.reshape(M, 2, M, 2, *a.shape[2:]), axis=(1, 3))
def hoehe(f):
    z = D + f"foto/{f['id']}-h."
    if f['land'] == 'SN':
        if not os.path.exists(z + 'png'): return None
        i = np.asarray(Image.open(z + 'png').convert('RGBA')); H = LUT[(i[..., 0] >> 2).astype(int) * 4096 + (i[..., 1] >> 2).astype(int) * 64 + (i[..., 2] >> 2)]; H = np.where(i[..., 3] < 255, np.nan, H)
        with np.errstate(all='ignore'): return np.nanmedian(H.reshape(M, 2, M, 2).transpose(0, 2, 1, 3).reshape(M, M, 4), -1)
    T = [D + f"foto/{f['id']}-{w}.tif" for w in (['h'] if f['land'] == 'MV' else ['o', 'u'])]
    if not all(map(os.path.exists, T)): return None
    A = [np.array(Image.open(t)).astype(np.float32) for t in T]; h = A[0] if len(A) == 1 else A[0] - A[1]
    if h.shape != (108, 108): return None
    k = 1 / math.cos(math.radians(f['lat'])); mx = R_ERDE * math.radians(f['lon']); my = R_ERDE * math.log(math.tan(math.pi / 4 + math.radians(f['lat']) / 2)); X, Y = np.meshgrid(mx + ACHSE * k, my - ACHSE * k)
    lon, lat = np.degrees(X / R_ERDE), np.degrees(2 * np.arctan(np.exp(Y / R_ERDE)) - math.pi / 2); E, No = utm(lat, lon); E0, N0 = utm(f['lat'], f['lon']); e0, n0 = round(float(E0)) - 54, round(float(N0)) - 54
    j, i = np.clip(np.floor(E - e0).astype(int), 0, 107), np.clip(np.floor(n0 + 108 - No).astype(int), 0, 107); H = h[i, j]; return np.where((H < -4) | (H > 70), np.nan, H)
def lehre(f):
    z = D + f"foto/{f['id']}-f.jpg"
    if not os.path.exists(z): return None
    rgb = np.asarray(Image.open(z).convert('RGB')); b = block(rgb.astype(np.float32)); K = f['karte']; hell = b.sum(-1)
    haus = [h['P'] for h in f['haus']]; innen, um = flaeche(haus, -0.8), flaeche(haus, 1.0)
    stras = Image.new('L', (M, M)); zs = ImageDraw.Draw(stras)
    for w in K:
        if w['t'] == 'weg' and w.get('L') and w['a'] in ('strasse', 'fahrweg', 'radweg', 'platz') and (w.get('b') or 0) >= 2.5 and w.get('s') not in ('gras', 'erde'): zs.line(px(w['L']), fill=1, width=max(1, int(w['b'] * 2 * 0.6)))
    S = (np.asarray(stras) > 0) | flaeche([w['P'] for w in K if w['t'] == 'flaeche' and w['a'] in ('parkplatz', 'platz', 'strasse')], -0.5); S &= ~um
    feld, wasser = flaeche([w['P'] for w in K if w['t'] == 'flaeche' and w['a'] in FELD], -3), flaeche([w['P'] for w in K if w['t'] == 'wasser' and w.get('P')], -1.0)
    # green or not
    gr = np.full((M, M), -1, np.int8); r = D + f"foto/{f['id']}-r.jpg"; ir = os.path.exists(r)
    if ir:
        c = block(np.asarray(Image.open(r).convert('RGB')).astype(np.float32)); n = (c[..., 0] - c[..., 1]) / (c[..., 0] + c[..., 1] + 8); licht = c[..., :2].sum(-1) > 95
        q = S & licht; q = q if q.sum() > 150 else innen & licht; m0 = MITTE[f['land']]; z0 = float(np.clip(np.median(n[q]), m0 - 0.08, m0 + 0.08)) if q.sum() > 150 else m0
        rest = licht & ~um & ~S; v = float(np.percentile(n[rest], 80)) if rest.sum() > 400 else m0 + 0.35; t = z0 + np.clip(0.4 * (v - z0), 0.09, 0.19)
        gr[licht & (n > t + 0.03)] = 1; gr[licht & (n < t - 0.03)] = 0
    ex = 2 * b[..., 1] - b[..., 0] - b[..., 2]; gr[(gr < 0) & (ex > 0.11 * hell + 6) & (hell > 110)] = 1
    # high or not
    H = hoehe(f); ho = np.full((M, M), -1, np.int8); rauh = None
    if H is not None:
        ok = np.isfinite(H); Hf = np.where(ok, H, 0); fein = f['land'] == 'SN'; oben, unten = (nd.maximum_filter(Hf, 3), nd.minimum_filter(Hf, 3)) if fein else (nd.maximum_filter(Hf, 5), nd.minimum_filter(Hf, 5))
        ho[ok & (oben < 0.8)] = 0; ho[ok & (unten > 1.7)] = 1; rauh = nd.generic_gradient_magnitude(nd.median_filter(Hf, 3), nd.sobel) / 4; rauh = nd.uniform_filter(rauh, 5)
        # a car is ground: something low, not green, no larger than one
        L, k = nd.label(ok & (Hf > 0.8) & (Hf < 2.3) & (gr != 1) & ~um);
        if k: a = nd.sum_labels(np.ones_like(Hf), L, np.arange(1, k + 1)) / 4; h9 = nd.maximum(Hf, L, np.arange(1, k + 1)); auto = np.isin(L, 1 + np.flatnonzero((a < 14) & (a > 3) & (h9 < 2.2))); ho[auto] = 0
    # what the page knows beside the photo: the walls of the map (a number each), how green it is in infrared (measured against the roofs), how high
    Z = Image.new('L', (M, M)); zz = ImageDraw.Draw(Z); [zz.polygon([((x + 48) * 2 - 0.5, (48 - y) * 2 - 0.5) for x, y in P], fill=1 + i % 250) for i, P in enumerate(haus)]; Kn = np.zeros((3, M, M), np.uint8); Kn[0] = np.asarray(Z)
    Kn[1:] = 255
    if ir: q = innen & licht; z1 = float(np.median(n[q])) if q.sum() > 100 else 0.0; Kn[1] = np.where(c[..., :2].sum(-1) > 40, np.clip((n - z1) / 0.01 + 100, 0, 250), 255).astype(np.uint8)
    if H is not None: Kn[2] = np.where(np.isfinite(H), np.clip(np.where(np.isfinite(H), H, 0) * 10 + 20, 0, 250), 255).astype(np.uint8)
    Y = np.zeros((M, M), np.uint8)
    set_ = lambda m, w: Y.__setitem__(m, w)
    set_((gr == 1) & (ho == 0), RAS); set_((gr == 1) & (ho == 1), BAUM); set_((gr == 1) & (ho < 0), RAS | BAUM)
    set_((gr == 0) & (ho == 0), PFL | ERDE); set_((gr == 0) & (ho < 0), PFL | ERDE | DACH if H is None else 0)
    if rauh is not None: set_((gr == 0) & (ho == 1), DACH | BAUM); set_((gr == 0) & (ho == 1) & (rauh > (1.1 if f['land'] == 'SN' else 1.4)), BAUM); eben = nd.binary_opening((gr == 0) & (ho == 1) & (rauh < 0.55), np.ones((3, 3))); set_(eben, DACH)
    set_((gr < 0) & (ho == 0), PFL | RAS | ERDE); set_((gr < 0) & (ho == 1), DACH | BAUM)
    # soil is brown, paving mostly grey: measured against the streets of the same photo
    s = (b[..., 0] - b[..., 2]) / (hell + 20); q = S & (hell > 150); s0 = float(np.median(s[q])) if q.sum() > 150 else float(np.median(s[(gr == 0) & (ho < 1)])) if ((gr == 0) & (ho < 1)).sum() > 200 else 0.02
    nackt = (Y == PFL | ERDE); set_(nackt & (s < s0 + 0.012), PFL); braun = nd.binary_opening(((Y == PFL | ERDE) | (Y == PFL | ERDE | DACH)) & (s > s0 + 0.05) & (ho < 1) & ~S & ~flaeche(haus, 4), np.ones((3, 3))); L, k = nd.label(braun)
    if k: a = nd.sum_labels(braun, L, np.arange(1, k + 1)) / 4; g_ = np.isin(L, 1 + np.flatnonzero(a > 150)); set_(g_, ERDE); set_(g_ & (b[..., 1] > 0.955 * b[..., 0]), ERDE | RAS)
    set_((gr == 0) & feld, ERDE); set_((gr < 1) & S & (ho < 1), PFL)
    # houses of the map, unless the heights say there is none
    weg = (ho == 0); set_(um & ~innen, 0); set_(innen & ~weg & (gr != 1), DACH); set_(innen & ~weg & (gr == 1), DACH | BAUM); set_(innen & weg, 0)
    # water of the map; a pool is bluer than anything else on the ground
    set_(wasser & (gr != 1), WAS); blau = (s0 - s > 0.1) & (b[..., 1] > b[..., 0] + 20) & (hell > 300) & ~S & (gr != 1) & ~um & (ho < 1); blau = nd.binary_opening(blau, np.ones((3, 3))); L, k = nd.label(blau)
    if k: a = nd.sum_labels(blau, L, np.arange(1, k + 1)) / 4; set_(np.isin(L, 1 + np.flatnonzero((a > 5) & (a < 160))), WAS)
    return rgb, Y, (H is not None) * 2 + ir, Kn
FARBE = {0: (0, 0, 0), PFL: (200, 200, 200), DACH: (220, 60, 50), RAS: (140, 210, 90), BAUM: (20, 110, 40), ERDE: (150, 95, 45), WAS: (60, 130, 240), PFL | ERDE: (185, 150, 110), DACH | BAUM: (140, 90, 40), RAS | BAUM: (80, 160, 70), PFL | ERDE | DACH: (210, 110, 110), PFL | RAS | ERDE: (120, 120, 90)}
def bunt(Y): a = np.zeros((*Y.shape, 3), np.uint8); [a.__setitem__(Y == k, v) for k, v in FARBE.items()]; return a
def orte():
    F = json.load(open(D + 'orte.json')); K = json.load(open(D + 'karte.json')) if os.path.exists(D + 'karte.json') else {}
    for f in F: f['karte'] = K.get(f['id'], f['weg'])
    return F
if __name__ == '__main__':
    F = orte()
    if sys.argv[1] == 'bild':
        W = sys.argv[2].split(','); Z = []
        for f in F:
            if f['id'] in W:
                r = lehre(f)
                if r: Z.append(np.concatenate([r[0], np.repeat(np.repeat(bunt(r[1]), 2, 0), 2, 1)], 1))
        h = (len(Z) + 1) // 2; Z += [np.zeros_like(Z[0])] * (2 * h - len(Z)); Image.fromarray(np.concatenate([np.concatenate(Z[:h]), np.concatenate(Z[h:])], 1)).save('/tmp/lehre.jpg', quality=88)
    else:
        t = time.time()
        with mp.Pool(3) as p: R = p.map(lehre, F, chunksize=20)
        R = [(f, r) for f, r in zip(F, R) if r]; np.save(D + 'k.npy', np.stack([r[3] for _, r in R])); np.save(D + 'y2.npy', np.stack([r[1] for _, r in R])); np.save(D + 'id2.npy', np.array([f['id'] for f, _ in R])); np.save(D + 'art.npy', np.array([r[2] for _, r in R], np.uint8))
        Y = np.stack([r[1] for _, r in R]); print(len(R), 'Fenster', round(time.time() - t), 's', {k: round(float((Y == k).mean()) * 100, 1) for k in np.unique(Y)})
