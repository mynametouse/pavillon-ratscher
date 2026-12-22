#!/usr/bin/env python3
"""natur-linien: the leaf pictures of the hedges and of what grows on walls, put together from CC0 photos of single leaves.

    python3 -I tools/garten/linien_laub.py <folder with LeafSet014/ LeafSet002/ …> [hecke wild rand]

Every folder holds the unpacked 1K-JPG set of ambientcg.com (Color, Opacity). Leaves are cut out one by one and laid over each other into tufts and
shoots – the deep ones dark, each with its shadow on what lies below. Writes viz3/extra/natur-linien/dist/gbau/linie/<name>.webp (512 × 512, four
cells of 256 px). Always the same (own random numbers). Sources and licence: viz3/extra/natur-linien/QUELLE.md.
"""
import math
import os
import random
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
ZIEL = os.path.join(ROOT, 'viz3', 'extra', 'natur-linien', 'dist', 'gbau', 'linie')
SS = 2            # drawn twice as large
Z = 256           # a cell


def satz(ordner, name, dreh=0):
    """the single leaves of a set: RGBA pictures cut to their size, tips up"""
    c = Image.open(os.path.join(ordner, name, name + '_1K-JPG_Color.jpg')).convert('RGB')
    o = Image.open(os.path.join(ordner, name, name + '_1K-JPG_Opacity.jpg')).convert('L')
    a = np.asarray(o) > 128
    # connected pieces by flooding a small copy
    k = 8
    kl = a[: a.shape[0] // k * k, : a.shape[1] // k * k].reshape(a.shape[0] // k, k, a.shape[1] // k, k).max((1, 3))
    nr = np.zeros(kl.shape, int)
    n = 0
    for y, x in zip(*np.nonzero(kl)):
        if nr[y, x]:
            continue
        n += 1
        st = [(y, x)]
        nr[y, x] = n
        while st:
            q, r = st.pop()
            for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
                u, v = q + dy, r + dx
                if 0 <= u < kl.shape[0] and 0 <= v < kl.shape[1] and kl[u, v] and not nr[u, v]:
                    nr[u, v] = n
                    st.append((u, v))
    L = []
    for i in range(1, n + 1):
        ys, xs = np.nonzero(nr == i)
        if len(ys) < 25:
            continue
        box = (xs.min() * k, ys.min() * k, (xs.max() + 1) * k, (ys.max() + 1) * k)
        b = c.crop(box).convert('RGBA')
        b.putalpha(o.crop(box))
        if dreh:
            b = b.rotate(dreh, expand=True)
        L.append(b)
    return L


def ton(im, f, hell=1.0):
    """multiplied by a colour (r, g, b)"""
    a = np.asarray(im).astype(np.float32)
    a[..., :3] *= np.array(f, np.float32) * hell
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')


def lege(B, blatt, x, y, w, lang, schmal=1.0, f=(1, 1, 1), hell=1.0, schatten=0.5, fuss=True, licht=0.0):
    """a leaf onto the picture: its foot (or middle) at x, y, its tip in the direction w (0 up, clockwise), lang px long; its shadow on what lies below"""
    s = lang / blatt.size[1]
    g = blatt.resize((max(2, int(blatt.size[0] * s * schmal)), max(2, int(lang))), Image.LANCZOS)
    g = ton(g, f, hell)
    if licht:
        # one half lit, the other in shade: a leaf is folded along its rib
        a = np.asarray(g).astype(np.float32)
        r = np.linspace(-1, 1, a.shape[1])[None, :, None]
        a[..., :3] *= 1 + licht * np.sign(r) * np.minimum(1, np.abs(r) * 3)
        g = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
    d = int(math.hypot(*g.size)) * 2 + 8
    t = Image.new('RGBA', (d, d))
    t.paste(g, (d // 2 - g.size[0] // 2, d // 2 - (g.size[1] if fuss else g.size[1] // 2)))
    t = t.rotate(-math.degrees(w), resample=Image.BICUBIC)
    px, py = int(x - d / 2), int(y - d / 2)
    if schatten:
        al = t.split()[3]
        sh = Image.new('RGBA', t.size, (10, 14, 4, 0))
        sh.putalpha(al.filter(ImageFilter.GaussianBlur(max(1.5, lang * 0.035))).point(lambda v: int(v * schatten)))
        unten = Image.new('RGBA', B.size)
        unten.alpha_composite(sh, (max(0, px + int(lang * 0.05)), max(0, py + int(lang * 0.08))), (max(0, -px), max(0, -py))) if px < B.size[0] and py < B.size[1] else None
        # the shadow falls only on leaves already there
        m = np.asarray(B).copy()
        u = np.asarray(unten).astype(np.float32)
        k = (u[..., 3:4] / 255) * (m[..., 3:4] / 255)
        m[..., :3] = (m[..., :3] * (1 - k) + u[..., :3] * k).astype(np.uint8)
        B.paste(Image.fromarray(m, 'RGBA'))
    B.alpha_composite(t, (max(0, px), max(0, py)), (max(0, -px), max(0, -py)))


def zweig(B, P, d0, d1, c):
    D = ImageDraw.Draw(B)
    n = 26
    Q = []
    for i in range(n + 1):
        t = i / n
        Q.append(((1 - t) ** 2 * P[0][0] + 2 * t * (1 - t) * P[1][0] + t * t * P[2][0], (1 - t) ** 2 * P[0][1] + 2 * t * (1 - t) * P[1][1] + t * t * P[2][1]))
    for i in range(n):
        r = d0 + (d1 - d0) * i / n
        D.line([Q[i], Q[i + 1]], fill=c + (255,), width=max(1, int(round(r))))
        D.ellipse([Q[i][0] - r / 2, Q[i][1] - r / 2, Q[i][0] + r / 2, Q[i][1] + r / 2], fill=c + (255,))
    return Q


def bueschel(R, S, n, lang, f, dunkel=0.42, rund=0.96, holz=(92, 78, 58)):
    """a round dense tuft seen from outside: leaves from the depth (dark) to the front (light), mostly pointing outwards and up"""
    N = Z * SS
    B = Image.new('RGBA', (N, N))
    m = N / 2
    for _ in range(7):
        w = R.uniform(0, 6.283)
        r = m * R.uniform(0.5, 0.85)
        zweig(B, [(m, m * 1.15), (m + math.sin(w + 0.5) * r * 0.5, m - math.cos(w + 0.5) * r * 0.5), (m + math.sin(w) * r, m - math.cos(w) * r)], 3 * SS, 1 * SS, holz)
    for i in range(n):
        t = i / (n - 1)
        l = lang * R.uniform(0.72, 1.12)
        a = R.uniform(0, 6.283)
        r = (m * rund - l * 0.62) * math.sqrt(R.random()) * (1 if t < 0.75 else 0.92)
        x, y = m + math.sin(a) * r, m - math.cos(a) * r
        w = a + R.uniform(-0.9, 0.9) if r > m * 0.25 else R.uniform(-1.6, 1.6)
        g = 1 + R.uniform(-0.12, 0.12)
        lege(B, R.choice(S), x - math.sin(w) * l * 0.4, y + math.cos(w) * l * 0.4, w, l, R.uniform(0.5, 1.0), (f[0] * g, f[1], f[2] * (2 - g)), dunkel + (1 - dunkel) * t ** 1.3 * R.uniform(0.86, 1.08), 0.55, licht=R.uniform(-0.12, 0.12))
    return B


def trieb(R, S, f, lang, n=15, holz=(120, 96, 66), krumm=0.2, neben=0, spitze=1.15, gegen=False):
    """a young shoot standing up from the lower edge, its leaves by turns on both sides, smaller and lighter towards the tip"""
    N = Z * SS
    B = Image.new('RGBA', (N, N))
    m = N / 2

    def ast(P, n, lang, d):
        Q = zweig(B, P, d * SS, 1.1 * SS, holz)
        for i in range(n):
            t = (i + 0.7) / n
            j = min(len(Q) - 2, int(t * (len(Q) - 1)))
            x, y = Q[j]
            dx, dy = Q[j + 1][0] - x, Q[j + 1][1] - y
            w0 = math.atan2(dx, -dy)
            for s in ((-1, 1) if gegen else ((-1) ** i,)):
                l = lang * (1.05 - 0.5 * t) * R.uniform(0.85, 1.1)
                lege(B, R.choice(S), x, y, w0 + s * R.uniform(0.75, 1.15) * (1 - 0.4 * t), l, R.uniform(0.6, 1.0), f, (0.72 + (spitze - 0.72) * t) * R.uniform(0.92, 1.06), 0.4, licht=R.uniform(-0.12, 0.12))
        x, y = Q[-1]
        lege(B, R.choice(S), x, y, math.atan2(Q[-1][0] - Q[-3][0], Q[-3][1] - Q[-1][1]), lang * 0.55, 0.8, f, spitze, 0.3)

    for q in range(neben):
        s = -1 if q % 2 else 1
        y0 = N * (0.72 - 0.16 * q)
        ast([(m, y0), (m + s * N * 0.12, y0 - N * 0.1), (m + s * N * R.uniform(0.2, 0.28), y0 - N * R.uniform(0.2, 0.3))], max(4, n // 2), lang * 0.85, 2.2)
    ast([(m, N * 1.0), (m + krumm * N * R.uniform(-0.6, 0.6), N * 0.5), (m + krumm * N * R.uniform(-1, 1), N * 0.13)], n, lang, 3.2)
    return B


def weich(a, r):
    """the mean over a square of 2 r + 1, edges held"""
    for ax in (0, 1):
        n = a.shape[ax]
        c = np.cumsum(np.concatenate([np.zeros_like(np.take(a, [0], ax)), a], ax), ax)
        i0, i1 = np.clip(np.arange(n) - r, 0, n), np.clip(np.arange(n) + r + 1, 0, n)
        a = (np.take(c, i1, ax) - np.take(c, i0, ax)) / (2 * r + 1)
    return a


def fertig(zellen, name, guete=86):
    """four cells to one picture; the colour runs on under the clear parts, so that no dark rim appears at a distance"""
    A = Image.new('RGBA', (2 * Z, 2 * Z))
    for i, b in enumerate(zellen):
        b = b.resize((Z, Z), Image.LANCZOS)
        A.paste(b, ((i % 2) * Z, (i // 2) * Z))
    a = np.asarray(A).astype(np.float32)
    al = a[..., 3:4] / 255
    f = a[..., :3] * al
    g = al.copy()
    out = a[..., :3].copy()
    fest = al[..., 0] > 0.6
    # push and pull: wider and wider means of what is there, inside each cell
    for y0 in (0, Z):
        for x0 in (0, Z):
            F, G = f[y0:y0 + Z, x0:x0 + Z], g[y0:y0 + Z, x0:x0 + Z]
            voll = np.zeros((Z, Z, 3), np.float32)
            da = np.zeros((Z, Z, 1), np.float32)
            for r in (2, 4, 8, 16, 32, 64, 128):
                bf, bg = weich(F, r), weich(G, r)
                n = (bg > 0.02) & (da < 0.5)
                voll = np.where(n, bf / np.maximum(bg, 1e-3), voll)
                da = np.where(n, 1, da)
            o = out[y0:y0 + Z, x0:x0 + Z]
            m = fest[y0:y0 + Z, x0:x0 + Z][..., None]
            out[y0:y0 + Z, x0:x0 + Z] = np.where(m, o, voll)
    B = Image.fromarray(np.concatenate([np.clip(out, 0, 255), a[..., 3:4]], -1).astype(np.uint8), 'RGBA')
    os.makedirs(ZIEL, exist_ok=True)
    B.save(os.path.join(ZIEL, name + '.webp'), quality=guete, alpha_quality=90, method=6, exact=True)
    print(name, os.path.getsize(os.path.join(ZIEL, name + '.webp')) // 1024, 'kB')


def hecke(o):
    R = random.Random(14)
    hb, bx = satz(o, 'LeafSet014'), satz(o, 'LeafSet002')
    G = (0.60, 0.72, 0.42)
    fertig([
        bueschel(R, hb, 150, 118 * SS / 2, G, 0.36),                                   # hornbeam: 256 px are 30 cm, a leaf 6 to 8 cm
        trieb(R, hb, (0.78, 0.92, 0.55), 118 * SS / 2, 11, krumm=0.12, neben=2),       # … a young shoot, lighter
        bueschel(R, bx, 150, 122 * SS / 2, (0.62, 0.72, 0.55), 0.34, holz=(80, 82, 52)), # box: twigs of 4 cm, 256 px are 18 cm
        trieb(R, bx, (0.92, 1.0, 0.72), 150 * SS / 2, 10, (104, 110, 62), 0.1, 3),
    ], 'hecke')


if __name__ == '__main__':
    o = sys.argv[1]
    for n in sys.argv[2:] or ['hecke']:
        globals()[n](o)
