"""karte.py: the first real part of the product film: the address is typed, the map flies down, border, house and trees light up. python3 karte.py <work folder> <out folder>"""
import json, math, os, sys
import cv2, numpy as np
from bild import *

W, Z = sys.argv[1], sys.argv[2]; os.makedirs(Z, exist_ok=True); K = W + '/karte/'; A = {'lon': 10.35, 'lat': 51.1, 'zoom': 5.9}; T = {'lon': 11.196591900000021, 'lat': 47.67470689999999}
mer = lambda la: math.log(math.tan(math.pi / 4 + la * math.pi / 360)) * 180 / math.pi


def ort(k):
    z = A['zoom'] + (20 - A['zoom']) * k; o = 2 ** (A['zoom'] - z) * (1 - min(1, k * 1.15) ** 2); return T['lon'] + (A['lon'] - T['lon']) * o, mer(T['lat']) + (mer(A['lat']) - mer(T['lat'])) * o, z


def ruhig(k, r=0.22): v = 1 / (1 - r); return (v * k * k) / (2 * r) if k < r else 1 - (v * (1 - k) ** 2) / (2 * r) if k > 1 - r else v * (k - r / 2)


# ---- the address (12.0 … 15.9 s of the film) ----
def adresse(f, sek=4.0):
    F = json.load(open(K + 'adresse.json')); fx, fy, fw, fh = [v * 1.5 for v in F['feld']]; kx, ky, kw, kh = [v * 1.5 for v in F['knopf']]; text = 25; L = [lies(K + f'adresse/{i:04d}.jpg') for i in range(text + 1)]; knopf = lies(K + 'adresse/0090.jpg'); N = round(sek * FPS); tasten = []
    for n in range(N):
        t = n / FPS; i = int(np.clip((t - 0.55) / 0.082 + 0.5 * math.sin(t * 9), 0, text)) if t > 0.55 else 0; im = knopf if t > 3.05 else L[i]
        if n and i != vor and i: tasten.append(round(t, 3))
        vor = i; s = 1.0 + 0.95 * weich(t / 1.5) + 0.05 * t; cx, cy = 0.075, 0.54
        y = naeher(im, s, cx, cy); X = lambda x, y_: ((x - cx * B) * s + cx * B, (y_ - cy * H) * s + cy * H); a, b, c = X(fx + fw * 0.55, fy + 130), X(fx + fw * 0.6, fy + 95), X(kx + kw * 0.56, ky + kh * 0.62)
        p = weg([(0, *a), (2.35, *b), (3.12, *c)], t); y = look(y, 'papier'); maus(y, *p, druck=(t - 3.3) / 0.5 if t > 3.3 else None, k=weich((t - 0.2) / 0.4))
        if t > sek - 0.28: y = cv2.addWeighted(y, 1 - weich((t - sek + 0.28) / 0.28), flug_bild(0.0), weich((t - sek + 0.28) / 0.28), 0)
        f.bild(y)
    return tasten


# ---- the way down ----
_s, _g = {}, {}
def still(i):
    if i not in _s: a = lies(W + f'/fundus/film_produkt/k2_flug_{i:02d}.jpg').astype(np.float32); _s[i] = np.clip((a - np.float32([1.3, 8.83, 8.06])) / np.float32([0.769, 0.7497, 0.748]), 0, 255).astype(np.uint8)
    return _s[i]
_m = np.clip(np.minimum(np.minimum(xx / 330, (B - xx) / 330), np.minimum(yy / 210, (H - 60 - yy) / 210)), 0, 1).astype(np.float32); _m = _m * _m * (3 - 2 * _m)
def drauf(y, bild, q, z, k=1.0, maske=None):
    """the still taken at q = (lon, merc, zoom) laid into the picture at z"""
    s = 2 ** (z[2] - q[2]); p = 256 * 2 ** z[2] / 360 * 1.5; dx, dy = (q[0] - z[0]) * p, -(q[1] - z[1]) * p; M = np.float32([[s, 0, B / 2 - s * B / 2 + dx], [0, s, H / 2 - s * H / 2 + dy]]); f = cv2.INTER_AREA if s < 0.6 else cv2.INTER_LINEAR if s < 1 else cv2.INTER_CUBIC
    a = cv2.warpAffine(bild, M, (B, H), flags=f); m = cv2.warpAffine(_m if maske is None else maske, M, (B, H), flags=cv2.INTER_LINEAR)[..., None] * k; return (y.astype(np.float32) * (1 - m) + a.astype(np.float32) * m).astype(np.uint8)
def flug_bild(k):
    """k 0 … 1 of the way (not of the time)"""
    k = min(1, max(0, k)); z = ort(k)
    if os.path.isdir(K + 'flug_echt'):  # (every picture of the way from the offices themselves)
        n = max(j for j in range(N_FLUG) if U[j] <= k + 1e-9); return drauf(np.zeros((H, B, 3), np.uint8), lies(K + f'flug_echt/{n:04d}.jpg'), ort(U[n]), z, 1.0, np.ones((H, B), np.float32))  # (the one before, a little larger: its edge never shows)
    n = min(range(N_FLUG), key=lambda j: abs(U[j] - k)); eins = np.ones((H, B), np.float32); y = drauf(lies(K + f'flug/{n:04d}.jpg'), lies(K + f'flug/{n:04d}.jpg'), ort(U[n]), z, 1.0, eins)
    if 9.3 < z[2] < 15.2:  # where tiles are missing here: the kept picture before, and the next one growing into it
        j = max(i for i in range(0, 61, 6) if ort(i / 60)[2] <= z[2]); a = drauf(y, still(j), ort(j / 60), z, 1.0, eins); y = cv2.addWeighted(y, 1 - weich((z[2] - 9.3) / 0.6), a, weich((z[2] - 9.3) / 0.6), 0) if z[2] < 14.9 else y
    for i in (18, 24, 30, 36, 42, 48, 54):
        q = ort(i / 60); d = q[2] - z[2]
        if -0.2 < d < 1.5: y = drauf(y, still(i), q, z, weich((d + 0.2) / 0.3) * weich((1.5 - d) / 0.35))
    e = lies(K + 'grenze/0001.jpg'); d = 20 - z[2]
    if d < 2.4: y = drauf(y, e, ort(1.0), z, weich((2.4 - d) / 0.6))
    return y
N_FLUG = 135; U = [ruhig(n / (N_FLUG - 1)) for n in range(N_FLUG)]
def flug(f, sek=5.25):
    N = round(sek * FPS)
    for n in range(N): k = ruhig(n / (N - 1), 0.26); f.bild(flug_bild(k))


# ---- closer, with the plot moving to the middle as far as the picture reaches ----
def heran(y, s, z, k):
    r = 0.5 / s; cx, cy = (min(1 - r, max(r, 0.5 + (q - 0.5) * k)) for q in z); M = np.float32([[s, 0, B / 2 - cx * B * s], [0, s, H / 2 - cy * H * s]]); return cv2.warpAffine(y, M, (B, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def zahlen(y, t, k=1.0):
    """how large it is, counted up; what stands on it"""
    if 'z' not in _g: p = json.load(open(W + '/murnau.json')); q = [sum(1 for b in p['bestand'] if b['typ'] == w) for w in ('baum', 'strauch')]; _g['z'] = f'{q[0]} Bäume' + (f', {q[1]} ' + ('Strauch' if q[1] == 1 else 'Sträucher') if q[1] else '')
    if t <= 0.9: return y
    z = weich((t - 0.9) / 1.3); w = worte(f'{int(1127 * z):,} m²'.replace(',', '.'), 74); lege(y, w, B - w.shape[1] - 70, 70, k * weich((t - 0.9) / 0.3)); w = worte('dein Grundstück', 34); lege(y, w, B - w.shape[1] - 70, 172, k * weich((t - 1.1) / 0.3))
    for ab, was, zeile in ((2.0, '1 Haus', 0), (2.9, _g['z'], 1)): w = worte(was, 34); lege(y, w, B - w.shape[1] - 70, 226 + 50 * zeile, k * weich((t - ab) / 0.3))
    return y


# ---- the plot lights up ----
def erkannt(f, sek=6.0):
    g = json.load(open(K + 'grenze.json')); ohne, mit = lies(K + 'grenze/0001.jpg'), lies(K + 'grenze/0000.jpg'); m = g['mpp']; O = g['mitte']; P = [((O[0] + x / m) * 1.5, (O[1] - y / m) * 1.5) for x, y in g['P']]; P = P + [P[0]]
    L = [math.dist(a, b) for a, b in zip(P, P[1:])]; ganz = sum(L); p = json.load(open(W + '/murnau.json')); co = math.cos(math.radians(47.675)); ox = (p['ort']['lon'] - g['ort']['lon']) * co * 111320 / m, -(p['ort']['lat'] - g['ort']['lat']) * 111132 / m
    welt = lambda x, y: ((640 + ox[0] + x / m) * 1.5, (360 + ox[1] - y / m) * 1.5); haus = np.array([welt(*q) for q in p['bestand'][0]['grundriss']]); baum = sorted([(*welt(b['x'], b['y']), b['krone'] / 2 / m * 1.5) for b in p['bestand'] if b['typ'] in ('baum', 'strauch')], key=lambda q: q[0])
    voll = np.zeros((H, B), np.uint8); cv2.fillPoly(voll, [np.int32(np.array(P) * 8)], 255, cv2.LINE_AA, 3); innen = cv2.GaussianBlur(voll, (0, 0), 1.5).astype(np.float32)[..., None] / 255; N = round(sek * FPS); ziel = welt(0, 0); 
    # every pixel of the line and its little signs appears when the light passes it
    dif = cv2.dilate((np.abs(mit.astype(np.int16) - ohne).max(2) > 5).astype(np.uint8), np.ones((5, 5), np.uint8)) > 0; py, px = np.nonzero(dif); best, wo, l0 = np.full(len(px), 1e9), np.zeros(len(px)), 0
    for a, b, l in zip(P, P[1:], L):
        u = np.clip(((px - a[0]) * (b[0] - a[0]) + (py - a[1]) * (b[1] - a[1])) / max(l * l, 1e-6), 0, 1); e = np.hypot(px - a[0] - (b[0] - a[0]) * u, py - a[1] - (b[1] - a[1]) * u); q = e < best; best[q] = e[q]; wo[q] = (l0 + l * u[q]) / ganz; l0 += l
    ort_k = np.full((H, B), 9.0, np.float32); nah = best < 95; ort_k[py[nah], px[nah]] = wo[nah]
    def spur(k):
        rest, Q = ganz * k, [P[0]]
        for a, b, l in zip(P, P[1:], L):
            if rest <= 0: break
            u = min(1, rest / l); Q.append((a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)); rest -= l
        return np.array(Q)
    for n in range(N):
        t = n / FPS; k = weich((t - 0.45) / 1.25); Q = spur(k); a = np.clip((k * 1.03 - ort_k) / 0.03, 0, 1); a = cv2.GaussianBlur(a, (0, 0), 1.2)[..., None]
        y = ohne.astype(np.float32); y = y * (1 - a) + mit.astype(np.float32) * a if k > 0 else y; d = weich((t - 1.3) / 0.6); y = y * (1 - 0.42 * d * (1 - innen))  # (outside it gets darker)
        glut = np.zeros((H, B), np.uint8); hell = 0.9 * (1 - weich((t - 2.0) / 0.8)) + 0.18
        if k > 0: cv2.polylines(glut, [np.int32(Q * 8)], False, 255, 9, cv2.LINE_AA, 3)
        q = cv2.GaussianBlur(glut, (0, 0), 14).astype(np.float32)[..., None] / 255; y = y + q * np.float32([70, 205, 255]) * hell * 2.0
        if 0 < k < 1: s = np.exp(-(((xx - Q[-1][0]) ** 2 + (yy - Q[-1][1]) ** 2) / 520))[..., None]; y = y + s * np.float32([190, 240, 255])
        h = weich((t - 1.95) / 0.35)
        if h > 0:
            l = np.zeros((H, B), np.uint8); cv2.fillPoly(l, [np.int32(haus * 8)], 255, cv2.LINE_AA, 3); r = np.zeros((H, B), np.uint8); cv2.polylines(r, [np.int32(haus * 8)], True, 255, 5, cv2.LINE_AA, 3); bl = math.exp(-((t - 2.15) / 0.28) ** 2)
            y = y + l[..., None].astype(np.float32) / 255 * np.float32([120, 170, 255]) * (0.12 + 0.75 * bl) * h; y = y * (1 - r[..., None] / 255 * h) + r[..., None].astype(np.float32) * h
        for j, (bx, by, br) in enumerate(baum):
            u = (t - 2.75 - 0.12 * j) / 0.42
            if u <= 0: continue
            e = 1 + 0.35 * math.exp(-5 * u) * math.cos(9 * u); c = np.zeros((H, B), np.uint8); cv2.circle(c, (int(bx * 8), int(by * 8)), int(br * e * 8), 255, 5, cv2.LINE_AA, 3); i = np.zeros((H, B), np.uint8); cv2.circle(i, (int(bx * 8), int(by * 8)), int(br * e * 8), 255, -1, cv2.LINE_AA, 3); a = min(1, u * 1.6)
            y = y + i[..., None].astype(np.float32) / 255 * np.float32([70, 190, 120]) * (0.16 + 0.55 * math.exp(-4 * u)) * a; y = y * (1 - c[..., None] / 255 * a) + c[..., None].astype(np.float32) / 255 * np.float32([150, 245, 190]) * a
        y = flach = np.clip(y, 0, 255).astype(np.uint8); s = 1 + 0.16 * weich(t / (sek - 1 / FPS)); y = heran(y, s, (ziel[0] / B, ziel[1] / H), weich(t / 3.6)) if t > 0 else y
        if n == N - 1: s = 1.16; cv2.imwrite(W + '/karte/erkannt_flach.png', flach); r = 0.5 / s; cx, cy = (min(1 - r, max(r, q)) for q in (ziel[0] / B, ziel[1] / H)); json.dump([[s, 0, B / 2 - cx * B * s], [0, s, H / 2 - cy * H * s]], open(W + '/karte/erkannt_naehe.json', 'w'))
        zahlen(y, t)
        f.bild(y)
    return y


if __name__ == '__main__':
    nur = sys.argv[3].split(',') if len(sys.argv) > 3 else ['adresse', 'flug', 'erkannt']
    for name in nur:
        f = Datei(f'{Z}/{name}.mp4'); r = globals()[name](f); print(name, f.zu(), 'Bilder', flush=True)
        if name == 'adresse': json.dump(r, open(f'{Z}/tasten.json', 'w'))
        if name == 'erkannt': cv2.imwrite(f'{Z}/erkannt_schluss.png', r)
