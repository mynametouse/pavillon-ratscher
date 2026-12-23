#!/usr/bin/env python3
"""natur-linien: the leaf pictures of the hedges and of what grows on walls, put together from CC0 photos of single leaves.

    python3 -I tools/garten/linien_laub.py <folder with LeafSet014/ LeafSet002/ …> [hecke wild mauer]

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


def bueschel(R, S, n, lang, f, dunkel=0.42, rund=0.96, holz=(92, 78, 58), wirr=0.9):
    """a round dense tuft seen from outside: leaves from the depth (dark) to the front (light), mostly pointing outwards and up (wirr: how far each turns
    from that – the skin of a cut hedge is no rosette)"""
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
        w = a + R.uniform(-wirr, wirr) if r > m * 0.25 else R.uniform(-1.6, 1.6)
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
        bueschel(R, hb, 520, 60 * SS / 2, G, 0.3, wirr=2.3),                           # hornbeam, cut twice a year: 256 px are 30 cm, a leaf 3 to 4 cm
        trieb(R, hb, (0.78, 0.92, 0.55), 66 * SS / 2, 17, krumm=0.12, neben=2),        # … a young shoot, lighter
        bueschel(R, bx, 150, 122 * SS / 2, (0.62, 0.72, 0.55), 0.34, holz=(80, 82, 52)), # box: twigs of 4 cm, 256 px are 18 cm
        trieb(R, bx, (0.92, 1.0, 0.72), 150 * SS / 2, 10, (104, 110, 62), 0.1, 3),
    ], 'hecke')


def bluete(R, r, tief=0.0, mitte=(214, 176, 70), herz=0.16):
    """one flower of five petals seen from above or at a slant, nearly white (the hedge's own colour comes on top): its picture 2 r wide"""
    N = int(2 * r + 4)
    y, x = np.mgrid[0:N, 0:N].astype(np.float32)
    x, y = (x - N / 2) / r, (y - N / 2) / r
    w0, kn, kw = R.uniform(0, 6.283), 1 - tief, R.uniform(0, 6.283)
    # squeezed along one direction: the flower looks aside
    u = x * math.cos(kw) + y * math.sin(kw)
    v = (-x * math.sin(kw) + y * math.cos(kw)) / kn
    d, w = np.hypot(u, v), np.arctan2(v, u) + w0
    a, hell = np.zeros((N, N), np.float32), np.full((N, N), 0.9, np.float32)
    for i in range(5):
        q = (w - i * 1.2566 + np.pi) % (2 * np.pi) - np.pi
        l = R.uniform(0.86, 1.0)
        # a petal: broad outside, notched, narrow at its foot
        rand = l * np.clip(1 - (np.abs(q) / 0.74) ** 3.2, 0, 1) ** 0.5 * (1 - 0.1 * np.exp(-((q / 0.13) ** 2)))
        m = np.clip((rand - d) * r * 0.55, 0, 1)
        h = 0.99 - 0.14 * np.abs(q) / 0.7 - 0.1 * np.clip(0.42 - d, 0, 1) / 0.42 + 0.03 * np.sin(q * 26) * np.clip(d, 0, 1) - 0.05 * (i % 2)
        hell = np.where(m > a, h * R.uniform(0.96, 1.0), hell)
        a = np.maximum(a, m)
    c = np.stack([hell * 252, hell * 250, hell * 246], -1)
    # the stamens
    kern = np.clip((herz - d) * r * 0.6, 0, 1)
    c = c * (1 - kern[..., None]) + np.array(mitte, np.float32) * 0.72 * kern[..., None]
    for _ in range(int(16 + r * 0.3)):
        z, e = R.uniform(0, 6.283), R.uniform(0.6, 1.9) * herz
        px, py = e * math.cos(z), e * math.sin(z) * kn
        X, Y = px * math.cos(kw) - py * math.sin(kw), px * math.sin(kw) + py * math.cos(kw)
        m = np.clip(1.3 - np.hypot(x - X, y - Y) * r / max(1.0, r * 0.045), 0, 1) * (a > 0.2)
        c = c * (1 - m[..., None]) + np.array(mitte, np.float32) * R.uniform(0.75, 1.1) * m[..., None]
    return Image.fromarray(np.concatenate([np.clip(c, 0, 255), a[..., None] * 255], -1).astype(np.uint8), 'RGBA')


def drauf(B, im, x, y, schatten=0.45):
    """a picture onto the cell, its middle at x, y, with its shadow on what lies below"""
    px, py = int(x - im.size[0] / 2), int(y - im.size[1] / 2)
    if schatten:
        al = im.split()[3].filter(ImageFilter.GaussianBlur(max(1.0, im.size[0] * 0.05))).point(lambda v: int(v * schatten))
        sh = Image.new('RGBA', im.size, (20, 24, 10, 0))
        sh.putalpha(al)
        u = Image.new('RGBA', B.size)
        u.alpha_composite(sh, (max(0, px + int(im.size[0] * 0.05)), max(0, py + int(im.size[1] * 0.1))))
        m, uu = np.asarray(B).copy(), np.asarray(u).astype(np.float32)
        k = (uu[..., 3:4] / 255) * (m[..., 3:4] / 255)
        m[..., :3] = (m[..., :3] * (1 - k) + uu[..., :3] * k).astype(np.uint8)
        B.paste(Image.fromarray(m, 'RGBA'))
    B.alpha_composite(im, (max(0, px), max(0, py)), (max(0, -px), max(0, -py)))


def klein(R, art, n):
    """a cell of 128 px: 'dolde' a flat head of tiny flowers · 'rispe' a dense upright one · 'beeren' hips and berries in a bunch · 'rose' one open flower"""
    N = n * SS
    B = Image.new('RGBA', (N, N))
    m = N / 2
    if art == 'rose':
        drauf(B, bluete(R, N * 0.47, 0.06, herz=0.13), m, m, 0)
        return B
    if art == 'beeren':
        for i in range(8):
            a = R.uniform(-1.2, 1.2)
            zweig(B, [(m, N * 0.98), (m + math.sin(a) * N * 0.12, N * 0.7), (m + math.sin(a) * N * 0.34, N * (0.46 + 0.1 * abs(a)))], 2.2 * SS / 2, 1.2, (96, 84, 52))
        for i in range(15):
            r = N * R.uniform(0.075, 0.1)
            x, y = m + R.uniform(-0.36, 0.36) * N, N * R.uniform(0.14, 0.62)
            Y, X = np.mgrid[0:int(2 * r + 4), 0:int(2 * r + 4)].astype(np.float32)
            X, Y = (X - r - 2) / r, (Y - r - 2) / r / 1.12
            d = np.hypot(X, Y)
            h = 0.55 + 0.42 * np.clip(-X * 0.5 - Y * 0.75, -0.7, 1) + 0.8 * np.exp(-(((X + 0.35) ** 2 + (Y + 0.42) ** 2) / 0.03))
            c = np.stack([h * 235, h * 225, h * 220], -1)
            drauf(B, Image.fromarray(np.concatenate([np.clip(c, 0, 255), (np.clip((1 - d) * r * 0.6, 0, 1) * 255)[..., None]], -1).astype(np.uint8), 'RGBA'), x, y, 0.5)
        return B
    # tiny flowers, the deep ones first
    n = 210 if art == 'dolde' else 230
    P = []
    for i in range(n):
        if art == 'dolde':
            a, r = R.uniform(0, 6.283), math.sqrt(R.random())
            # an umbel falls apart into smaller ones
            q = round(a / 6.283 * 7) / 7 * 6.283
            a = a * 0.62 + q * 0.38
            P.append((m + math.cos(a) * r * N * 0.43, m + math.sin(a) * r * N * 0.4, 1 - 0.32 * r * R.random()))
        else:
            t = R.random() ** 0.8
            b = N * (0.27 * (1 - t) ** 0.75 + 0.035)
            P.append((m + R.uniform(-1, 1) * b + math.sin(t * 5) * N * 0.02, N * (0.95 - 0.88 * t), 1 - 0.3 * R.random()))
    if art == 'rispe':
        zweig(B, [(m, N), (m, N * 0.5), (m, N * 0.12)], 3, 1.5, (110, 104, 60))
    else:
        for i in range(9):
            a = i / 9 * 6.283
            zweig(B, [(m, m), (m + math.cos(a) * N * 0.16, m + math.sin(a) * N * 0.15), (m + math.cos(a) * N * 0.36, m + math.sin(a) * N * 0.33)], 3, 1.5, (120, 128, 78))
    for i, (x, y, h) in enumerate(P):
        t = i / n
        b = bluete(R, N * R.uniform(0.034, 0.045), R.uniform(0, 0.35), (205, 196, 120), 0.24)
        drauf(B, ton(b, (1, 1, 1), h * (0.66 + 0.34 * t)), x, y, 0.4)
    return B


def gefuellt(R, r, tief=0.0, n=34, dunkel=0.3):
    """a double rose seen from above or at a slant, nearly white: petals from the outside to its heart, each lit at its rim, each with its shadow below"""
    N = int(2 * r + 6)
    y, x = np.mgrid[0:N, 0:N].astype(np.float32)
    x, y = (x - N / 2) / r, (y - N / 2) / r
    kw, kn = R.uniform(0, 6.283), 1 - tief
    u0, v0 = x * math.cos(kw) + y * math.sin(kw), (-x * math.sin(kw) + y * math.cos(kw)) / kn
    a, hell = np.zeros((N, N), np.float32), np.full((N, N), 0.8, np.float32)
    w = R.uniform(0, 6.283)
    for i in range(n):
        t = i / (n - 1)
        w += 2.39996 + R.uniform(-0.25, 0.25)
        # the heart sits a little towards the light, its petals stand steep: narrow crescents
        rr, g = 0.6 * (1 - t) ** 0.85, 0.42 - 0.27 * t
        cx, cy = math.cos(w) * rr, math.sin(w) * rr
        rad = ((u0 - cx) * math.cos(w) + (v0 - cy) * math.sin(w)) / (g * (0.95 - 0.25 * t))
        quer = (-(u0 - cx) * math.sin(w) + (v0 - cy) * math.cos(w)) / (g * (1.22 + 0.25 * t))
        d = np.hypot(rad, quer) * (1 + 0.05 * np.sin(5 * np.arctan2(quer, rad) + w))
        # its shadow on those below
        hell *= 1 - dunkel * np.clip(1.42 - d, 0, 0.42) / 0.42
        m = np.clip((1 - d) * r * g * 0.7, 0, 1)
        h = 0.66 + 0.33 * np.clip(rad * 0.62 + 0.42, 0, 1) ** 1.3 + 0.06 * np.clip(rad - 0.7, 0, 0.3) / 0.3 - 0.1 * t
        hell = hell * (1 - m) + h * R.uniform(0.95, 1.02) * m
        a = np.maximum(a, m)
    c = np.stack([hell * 254, hell * 250, hell * 246], -1)
    return Image.fromarray(np.concatenate([np.clip(c, 0, 255), a[..., None] * 255], -1).astype(np.uint8), 'RGBA')


def rosenzweig(R, n, art):
    """a cell of 128 px, flowers without their leaves (the hedge's colour must not touch those): 'einfach' a cluster of open flowers and buds as they stand
    at the end of a shoot · 'gefuellt' a cluster of double roses · 'eine' one double rose with its bud"""
    N = n * SS
    B = Image.new('RGBA', (N, N))
    m = N / 2
    voll = art != 'einfach'
    abst, rand, zahl = {'einfach': (0.165, 0.39, 15), 'gefuellt': (0.25, 0.31, 7), 'eine': (0.5, 0.0, 1)}[art]
    P = []
    for i in range(900):
        a, r = R.uniform(0, 6.283), N * rand * math.sqrt(R.random())
        x, y = m + math.cos(a) * r, m + math.sin(a) * r * 0.94
        if all(math.hypot(x - p[0], y - p[1]) > N * abst for p in P):
            P.append((x, y))
        if len(P) >= zahl:
            break
    # their stalks, from below
    for x, y in P:
        zweig(B, [(m, N * 0.9), (m + (x - m) * 0.4, m + (y - m) * 0.2 + N * 0.16), (x, y)], 1.1 * SS, 0.7 * SS, (112, 124, 78))
    for i, (x, y) in enumerate(P):
        if voll:
            if art == 'eine':
                drauf(B, gefuellt(R, N * 0.42, 0.12), x, y, 0)
            elif i >= 5:
                drauf(B, gefuellt(R, N * 0.095, 0.3, 9, 0.2), x, y, 0.5)
            else:
                drauf(B, gefuellt(R, N * R.uniform(0.165, 0.2), R.uniform(0.04, 0.24), 17, 0.2), x, y, 0.5)
        elif R.random() < 0.2:
            drauf(B, ton(bluete(R, N * 0.045, 0.3, (225, 220, 210), 0.5), (1, 1, 1), 0.86), x, y, 0.5)
        else:
            drauf(B, bluete(R, N * R.uniform(0.1, 0.125), R.uniform(0.0, 0.35)), x, y, 0.55)
    return B


def wild(o):
    """a hedge that grows as it likes: a loose tuft, a long arching shoot; and eight small ones: two clusters of open flowers, one of double roses, one double
    rose · umbel, panicle, berries, one flower"""
    R = random.Random(24)
    a, b, c = satz(o, 'LeafSet024'), satz(o, 'LeafSet001'), satz(o, 'LeafSet014')
    vier, rosen = Image.new('RGBA', (Z * SS, Z * SS)), Image.new('RGBA', (Z * SS, Z * SS))
    for i, art in enumerate(('dolde', 'rispe', 'beeren', 'rose')):
        vier.paste(klein(R, art, Z // 2), ((i % 2) * Z * SS // 2, (i // 2) * Z * SS // 2))
    for i, art in enumerate(('einfach', 'einfach', 'gefuellt', 'eine')):
        rosen.paste(rosenzweig(random.Random(61 + i), Z // 2, art), ((i % 2) * Z * SS // 2, (i // 2) * Z * SS // 2))
    fertig([
        bueschel(R, a + b, 74, 104 * SS / 2, (0.78, 0.9, 0.6), 0.36, rund=1.0),      # 256 px are 36 cm
        trieb(R, a + c[:3], (0.92, 1.02, 0.7), 112 * SS / 2, 10, (118, 100, 70), 0.55, 3, 1.12),
        rosen,
        vier,
    ], 'wild', 88)


def wedel(R, S, f, breit, n, lang, schmal, holz, stiel=0.08, d=9, prof=None):
    """a fern's frond, drawn 1000 px long in its true proportions: leaflets in pairs along the rib, the tip above"""
    H, W = 1000, int(1000 * breit)
    B = Image.new('RGBA', (W, H))
    m = W / 2
    k = R.uniform(-0.05, 0.05) * W
    Q = zweig(B, [(m, H * 1.0), (m + k, H * 0.5), (m, H * 0.02)], d, 2, holz)
    prof = prof or (lambda t: (0.42 + 0.58 * min(1, t / 0.32)) * (1 - max(0, (t - 0.32) / 0.68) ** 1.5) + 0.035)
    P = []
    for i in range(n):
        t = i / (n - 1)
        for s in (-1, 1):
            P.append((t, s))
    # the ones near the tip lie on top
    for t, s in P:
        y = stiel + (0.985 - stiel) * t ** 0.94 + s * 0.004
        j = min(len(Q) - 2, int(y * (len(Q) - 1)))
        x0, y0 = Q[j]
        l = lang * H * prof(t) * R.uniform(0.92, 1.06)
        w = s * (1.42 - 0.62 * t + R.uniform(-0.07, 0.07))
        lege(B, R.choice(S), x0, y0, w, max(10, l), schmal * R.uniform(0.9, 1.1), f, (0.8 + 0.3 * t) * R.uniform(0.93, 1.05), 0.5, licht=s * 0.09)
    zweig(B, [(m, H * 1.0), (m + k, H * 0.5), (m, H * 0.02)], d * 0.6, 1.5, holz)
    return B


def efeu(R, alt, jung, n, lang):
    """ivy on a wall seen from the front: leaf over leaf, their tips hanging, old dark ones with pale veins and a few fresh"""
    N = Z * SS
    B = Image.new('RGBA', (N, N))
    m = N / 2
    for _ in range(6):
        w = R.uniform(0, 6.283)
        zweig(B, [(m, m), (m + math.sin(w + 0.6) * m * 0.45, m - math.cos(w + 0.6) * m * 0.45), (m + math.sin(w) * m * 0.88, m - math.cos(w) * m * 0.88)], 3 * SS, 1.2 * SS, (98, 84, 66))
    for i in range(n):
        t = i / (n - 1)
        l = lang * R.uniform(0.62, 1.12)
        a, r = R.uniform(0, 6.283), (m - l * 0.62) * math.sqrt(R.random())
        x, y = m + math.sin(a) * r, m - math.cos(a) * r
        w = math.pi + R.uniform(-1.05, 1.05) + 0.5 * math.sin(a) * -1
        neu = R.random() < 0.24
        f = (0.7, 0.86, 0.62) if neu else (0.62, 0.8, 0.52)
        lege(B, R.choice(jung if neu else alt), x - math.sin(w) * l * 0.45, y + math.cos(w) * l * 0.45, w, l, R.uniform(0.8, 1.02), f, (0.42 + 0.58 * t ** 1.2) * R.uniform(0.88, 1.08), 0.55, licht=R.uniform(-0.1, 0.1))
    return B


def mauer(o):
    """what grows on a wall: a fern's frond, two of the maidenhair spleenwort side by side, ivy from the front, an ivy shoot"""
    R = random.Random(33)
    hb, rund = satz(o, 'LeafSet014'), satz(o, 'LeafSet024')[:6]
    e1, e2 = satz(o, 'LeafSet017'), satz(o, 'LeafSet029', 90)[:7]
    alt = [e1[0], e1[2], e1[2], e1[4]]
    kl = Image.new('RGBA', (Z * SS, Z * SS))
    for i in range(2):
        b = wedel(R, rund, (0.74, 0.98, 0.6), 0.17, 25, 0.078, 0.8, (58, 40, 30), 0.05, 7, lambda t: (0.7 + 0.3 * min(1, t / 0.3)) * (1 - 0.72 * max(0, (t - 0.4) / 0.6) ** 1.4))
        kl.paste(b.resize((Z * SS // 2, Z * SS), Image.LANCZOS), (i * Z * SS // 2, 0))
    fertig([
        wedel(R, hb, (0.62, 0.86, 0.44), 0.36, 27, 0.175, 0.42, (120, 128, 70)),
        kl,
        efeu(R, alt, e2, 62, 92 * SS / 2),
        trieb(R, alt[:3] + e2, (0.72, 0.9, 0.6), 88 * SS / 2, 11, (112, 92, 70), 0.4, 2, 1.1),
    ], 'mauer', 84)


if __name__ == '__main__':
    o = sys.argv[1]
    for n in sys.argv[2:] or ['hecke']:
        globals()[n](o)
