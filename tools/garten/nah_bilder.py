#!/usr/bin/env python3
"""natur-nah: the picture sheet of the near layer (render/nah.js) – everything drawn here by rule, nothing taken from anywhere (own work).

One sheet of 1024 x 1024 px in two files: nah_col.webp (colour, cover in the alpha) and nah_nrm.webp (slope of the surface in red and green,
roughness in blue). The cells and their real size stand in CELLS below; the same table is written to viz3/src/render/nah_zellen.js.

    python3 tools/garten/nah_bilder.py            writes viz3/extra/natur-nah/dist/nah/*.webp and viz3/src/render/nah_zellen.js
    python3 tools/garten/nah_bilder.py --blick F  a contact sheet on grey, for the eye
"""
import json, os, sys
import numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.join(ROOT, 'viz3', 'extra', 'natur-nah', 'dist', 'nah')
S = 1024
# name: [x, y, w, h (px, from the top left), real width (m)] – the height follows from the pixels
CELLS = {
    'moos1': [0, 0, 256, 256, 0.15], 'moos2': [256, 0, 256, 256, 0.17], 'algen': [512, 0, 256, 256, 0.4], 'hirn': [768, 0, 256, 256, 0.16],
    'moosband': [0, 256, 512, 128, 0.5], 'spritz': [0, 384, 512, 128, 0.62],
    'flechte1': [512, 256, 128, 128, 0.07], 'flechte2': [640, 256, 128, 128, 0.05], 'flechte3': [768, 256, 128, 128, 0.06], 'flechte4': [896, 256, 128, 128, 0.08],
    'schnecke': [512, 384, 512, 64, 0.6], 'riss1': [512, 448, 512, 32, 0.42], 'riss2': [512, 480, 512, 32, 0.42],
    'lauf1': [0, 512, 128, 256, 0.18], 'lauf2': [128, 512, 128, 256, 0.18], 'rost1': [256, 512, 64, 256, 0.022], 'rost2': [320, 512, 64, 256, 0.022],
    'torx': [384, 512, 64, 64, 0.0135], 'kreuz': [448, 512, 64, 64, 0.0135], 'nagelalt': [384, 576, 64, 64, 0.012], 'nagel': [448, 576, 64, 64, 0.0105],
    'bolzen': [384, 640, 64, 64, 0.046], 'dollen': [448, 640, 64, 64, 0.03], 'harz': [384, 704, 64, 64, 0.02], 'tropfen': [448, 704, 64, 64, 0.03],
    'blatt1': [512, 512, 128, 128, 0.1], 'blatt2': [640, 512, 128, 128, 0.075], 'blatt3': [768, 512, 128, 128, 0.085], 'blatt4': [896, 512, 128, 128, 0.12],
    'klee': [512, 640, 128, 128, 0.042], 'bluemchen': [640, 640, 128, 128, 0.024], 'ast': [768, 640, 128, 128, 0.05], 'feder': [896, 640, 128, 64, 0.09],
    'eichel': [896, 704, 64, 64, 0.036], 'klecks': [960, 704, 64, 64, 0.045],
    'kiesel1': [0, 768, 64, 64, 0.03], 'kiesel2': [64, 768, 64, 64, 0.03], 'kiesel3': [128, 768, 64, 64, 0.03], 'kiesel4': [192, 768, 64, 64, 0.03],
    'zweig1': [0, 832, 256, 64, 0.22], 'zweig2': [0, 896, 256, 64, 0.2], 'heu': [0, 960, 256, 64, 0.2],
    'krumen': [256, 768, 128, 128, 0.12], 'ameise': [384, 768, 64, 64, 0.0085], 'spinne': [448, 768, 64, 64, 0.032], 'schatten': [384, 832, 64, 64, 0.1], 'loewe': [448, 832, 64, 64, 0.09],
    'gras1': [256, 896, 128, 128, 0.075], 'gras2': [384, 896, 128, 128, 0.085],
    'kante': [512, 768, 512, 32, 0.5], 'dichtung': [512, 800, 512, 16, 0.5], 'fuge': [512, 816, 512, 16, 0.5],
    'klee2': [512, 832, 128, 128, 0.06], 'wegerich': [640, 832, 128, 128, 0.11], 'moos3': [768, 832, 192, 192, 0.09], 'puenktchen': [960, 832, 64, 64, 0.05], 'rinde': [512, 960, 256, 64, 0.16],
    'halm': [960, 896, 64, 128, 0.012],
}
rng = np.random.default_rng(20261223)
COL = np.zeros((S, S, 3)); ALP = np.zeros((S, S)); HGT = np.zeros((S, S)); ROU = np.full((S, S), 0.92)
clip = np.clip


def rau(h, w, s, wrap=True, seed=None):
    """Smooth noise of grain s px, mean 0, spread 1."""
    r = np.random.default_rng(seed) if seed is not None else rng
    n = nd.gaussian_filter(r.standard_normal((h, w)), s, mode='wrap' if wrap else 'reflect')
    return n / (n.std() + 1e-9)


def fbm(h, w, s, n=4, k=0.5, wrap=True):
    o = np.zeros((h, w)); a = 1.0
    for i in range(n):
        o += a * rau(h, w, max(0.35, s / 2**i), wrap); a *= k
    return o / o.std()


def st(a, b, x):
    t = clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def ton(a, b, t):
    t = clip(t, 0, 1)[..., None]; return np.array(a) / 255 * (1 - t) + np.array(b) / 255 * t


def leg(name, col, alp, hgt=None, rou=None):
    x, y, w, h = CELLS[name][:4]
    COL[y:y + h, x:x + w] = clip(col, 0, 1); ALP[y:y + h, x:x + w] = clip(alp, 0, 1)
    if hgt is not None: HGT[y:y + h, x:x + w] = hgt
    if rou is not None: ROU[y:y + h, x:x + w] = rou


def groesse(name):
    x, y, w, h = CELLS[name][:4]; return h, w


def raster(h, w):
    y, x = np.mgrid[0:h, 0:w]; return y + 0.5, x + 0.5


def rand(h, w, n=5):
    """1 inside, falling to 0 over the last n px: nothing may touch a cell's border."""
    y, x = raster(h, w); d = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y)); return st(0.5, n, d)


# ---------------------------------------------------------------- moss, algae, lichen ----------------------------------------------------------------
def kissen(h, w, dichte, r0, r1, wo, wrap=False):
    """Cushions: domes of radius r0..r1 px where the field wo (0..1) lets them grow. → height (px), which one (tone)."""
    y, x = raster(h, w); H = np.zeros((h, w)); T = np.zeros((h, w)); n = 0; versuche = 0
    while n < dichte and versuche < dichte * 12:
        versuche += 1
        cx, cy = rng.uniform(0, w), rng.uniform(0, h)
        if rng.random() > wo[int(cy) % h, int(cx) % w]: continue
        r = r0 + (r1 - r0) * rng.random() ** 1.8 * (0.35 + 0.65 * wo[int(cy) % h, int(cx) % w]); n += 1
        x0, x1, y0, y1 = int(cx - r - 2), int(cx + r + 3), int(cy - r - 2), int(cy + r + 3)
        if not wrap and (x0 < 2 or y0 < 2 or x1 > w - 2 or y1 > h - 2): continue
        yy = np.arange(max(0, y0), min(h, y1)); xx = np.arange(x0, x1); X = xx % w
        if len(yy) == 0: continue
        e = rng.uniform(0.75, 1.0); a = rng.uniform(0, np.pi)
        dx = (xx - cx)[None, :]; dy = (yy - cy)[:, None]; u = dx * np.cos(a) + dy * np.sin(a); v = (-dx * np.sin(a) + dy * np.cos(a)) / e
        d2 = (u * u + v * v) / (r * r); q = np.where(d2 < 1, np.sqrt(clip(1 - d2, 0, 1)) * r * 0.62, 0)
        ix = np.ix_(yy, X); neu = q > H[ix]; t = rng.uniform(0, 1)
        B = H[ix]; B[neu] = q[neu]; H[ix] = B; B = T[ix]; B[neu] = t; T[ix] = B
    return H, T


def moos(name, dichte, r0, r1, wo, wrap=False, haar=0.4, braun=0.12):
    h, w = groesse(name); H, T = kissen(h, w, dichte, r0, r1, wo, wrap)
    m = H / (r1 * 0.62)
    # leaflets: tiny stars – bright grains on dark ground
    g1 = rau(h, w, 0.62, wrap); g2 = rau(h, w, 1.25, wrap); korn = 0.62 * g1 + 0.5 * g2
    hell = clip(0.20 + 0.62 * st(0.02, 0.75, m) + 0.17 * korn + 0.18 * (T - 0.5), 0, 1)
    C = ton((24, 31, 12), (84, 98, 30), hell * 1.7); C = np.where((hell > 0.58)[..., None], ton((84, 98, 30), (156, 164, 66), (hell - 0.58) / 0.42), C)
    b = st(0.9, 2.0, fbm(h, w, 13, 3, wrap=wrap)) * braun * 4; C = C * (1 - b[..., None]) + ton((58, 44, 20), (128, 102, 50), hell) * b[..., None]
    A = st(0.0, 0.12, m + 0.05 * korn * (m > 0)) * (m > 0.004)
    # what lies thin between the cushions
    film = st(0.35, 0.95, nd.gaussian_filter((m > 0).astype(float), 5, mode='wrap' if wrap else 'constant')) * 0.62 * st(-1.0, 1.0, g2 + 0.6 * g1)
    A = np.maximum(A, film)
    H2 = H + haar * (g1 * 1.25 + g2 * 0.9) * st(0.02, 0.3, m)
    return C, A, H2


def moose():
    for name, n, r0, r1, k in (('moos1', 420, 5, 17, 1.0), ('moos2', 260, 3, 11, 0.55), ('moos3', 240, 4, 15, 1.1)):
        h, w = groesse(name); y, x = raster(h, w); r = np.hypot(x - w / 2, y - h / 2) / (w / 2)
        wo = clip(st(0.98, 0.35, r + 0.17 * fbm(h, w, w / 9, 3, wrap=False)) * k + (0.12 if name == 'moos2' else 0) * st(1.0, 0.7, r), 0, 1)
        C, A, H = moos(name, n, r0, r1, wo); leg(name, C, A * rand(h, w, 7), H, np.full((h, w), 0.97))
    # the band: thick at its foot (bottom), ragged above; runs on sideways without a seam
    h, w = groesse('moosband'); y, x = raster(h, w); oben = 1 - y / h
    g = fbm(h, w, 26, 3) * 0.17; wo = clip(st(0.72, 0.05, oben + g) * 1.15, 0, 1)
    C, A, H = moos('moosband', 760, 3, 13, wo, wrap=True, braun=0.2); leg('moosband', C, A * st(0, 6, y), H, np.full((h, w), 0.97))


def algen():
    h, w = groesse('algen'); y, x = raster(h, w); r = np.maximum(abs(x / w - 0.5), abs(y / h - 0.5)) * 2
    n = 0.6 * fbm(h, w, 26, 4) + 0.35 * nd.gaussian_filter(rng.standard_normal((h, w)), (26, 3), mode='wrap') * 9 + 0.32 * rau(h, w, 1.1)
    a = st(-0.9, 1.7, n) * st(1.0, 0.45, r + 0.12 * fbm(h, w, 20, 2)); t = 0.5 + 0.22 * rau(h, w, 2.2) + 0.2 * rau(h, w, 0.7)
    leg('algen', ton((52, 66, 30), (112, 128, 62), t), a * 0.62, 0.25 * rau(h, w, 1.1) * a, np.full((h, w), 0.9))


def flechten():
    def rosette(name, innen, rand_, lappen, scheiben, sc, ring=0.0):
        h, w = groesse(name); y, x = raster(h, w); dx, dy = x - w / 2, y - h / 2; r = np.hypot(dx, dy) / (w / 2); a = np.arctan2(dy, dx)
        n1 = fbm(h, w, 9, 3, wrap=False); k = np.zeros((h, w))
        for i in range(3): k += np.cos(a * (lappen + 5 * i) + rng.uniform(0, 6.28) + n1 * 0.9 + 3.0 * r) / (i + 1)
        R = 0.8 + 0.09 * k + 0.07 * n1; d = R - r
        A = st(0.0, 0.035, d); H = clip(d * 14, 0, 2.4) + 0.8 * rau(h, w, 1.1) * st(0.05, 0.2, d) + 1.3 * (0.5 + 0.5 * k / 1.8) * st(0.5, 0.0, d)
        t = st(0.0, 0.6, d) + 0.18 * rau(h, w, 1.2); C = ton(rand_, innen, t)
        rip = 0.82 + 0.18 * st(-0.4, 0.8, k + 0.4 * rau(h, w, 1.5)); C = C * (rip + (1 - rip) * st(0.25, 0.6, d))[..., None]
        for _ in range(scheiben):
            q = rng.uniform(0, 0.42) * w; b = rng.uniform(0, 6.28); cx, cy, rr = w / 2 + q * np.cos(b), h / 2 + q * np.sin(b), rng.uniform(1.6, 4.2)
            e = np.hypot(x - cx, y - cy) / rr; m = st(1.15, 0.85, e)[..., None]; C = C * (1 - m) + (np.array(sc) / 255 * (0.72 + 0.4 * st(0.6, 1.0, e))[..., None]) * m; H += 1.5 * st(1.1, 0.7, e)
        if ring: A *= 1 - ring * st(0.45, 0.75, d) * st(-0.3, 0.9, n1)
        leg(name, C, A * rand(h, w, 3), H, np.full((h, w), 0.95))
    rosette('flechte1', (124, 134, 106), (176, 186, 156), 9, 6, (92, 72, 46), 0.75)
    rosette('flechte2', (196, 118, 22), (226, 160, 44), 11, 34, (176, 88, 16), 0.0)
    rosette('flechte3', (172, 174, 158), (204, 204, 190), 6, 70, (44, 44, 42), 0.0)
    h, w = groesse('flechte4'); y, x = raster(h, w); r = np.hypot(x - w / 2, y - h / 2) / (w / 2)
    n = fbm(h, w, 5, 3, wrap=False); a = st(0.1, 0.75, n) * st(0.98, 0.5, r); leg('flechte4', ton((26, 28, 24), (70, 74, 56), 0.4 + 0.3 * rau(h, w, 1)), a * 0.9, a * 1.6, np.full((h, w), 0.95))


# ---------------------------------------------------------------- wood ----------------------------------------------------------------
def hirn():
    h, w = groesse('hirn'); y, x = raster(h, w); dx, dy = x - w * 0.5, y - h * 0.5; a = np.arctan2(dy, dx); r = np.hypot(dx, dy)
    # the rings: wavy, not quite round, near years and far years
    wel = np.zeros((h, w))
    for k in range(2, 9): wel += np.cos(k * a + rng.uniform(0, 6.28)) / k * rng.uniform(0.5, 1)
    n = fbm(h, w, 30, 3, wrap=False); q = r * (1 + 0.018 * wel) + 1.6 * n * st(4, 60, r)
    kanten = np.cumsum(np.concatenate([[3.0], rng.uniform(4.6, 9.6, 14), rng.uniform(3.6, 7.2, 50)])); i = np.searchsorted(kanten, q); i = clip(i, 0, len(kanten) - 1)
    a0 = np.where(i > 0, kanten[np.maximum(i - 1, 0)], 0); t = clip((q - a0) / np.maximum(kanten[i] - a0, 1e-3), 0, 1)  # 0 spring wood … 1 late wood
    dunkel = st(0.35, 0.93, t) * (1 - st(0.95, 1.0, t) * 0.55); jahr = np.random.default_rng(5).uniform(-0.08, 0.08, len(kanten) + 1)[i]
    C = ton((222, 188, 134), (166, 112, 62), dunkel * 0.95 + jahr + 0.05 * rau(h, w, 0.6)); kern = st(66, 40, q); C = C * (1 - 0.16 * kern[..., None] * np.array([0.5, 0.9, 1.25]))
    # rays, the saw's faint arcs, grime that settles in the pores
    str_ = nd.map_coordinates(rng.standard_normal((40, 1400)), [np.minimum(r / 6, 39), (a + np.pi) / (2 * np.pi) * 1399], order=1); C *= (1 + 0.05 * str_)[..., None]
    saege = np.sin((x * 0.86 + y * 0.5 + 9 * np.sin(y / 70)) * 0.9); C *= (1 + 0.012 * saege)[..., None]; C *= (0.93 + 0.07 * st(-1.4, 0.6, fbm(h, w, 18, 3, wrap=False)))[..., None]
    H = -0.75 * (1 - dunkel) + 0.12 * saege + 0.22 * rau(h, w, 0.9)
    # drying cracks from the pith outward
    dun = np.zeros((h, w)); b0 = rng.uniform(0, 6.28)
    for k in range(6):
        b = b0 + k * 2 * np.pi / 6 + rng.uniform(-0.35, 0.35); l = rng.uniform(26, 118) if k else 124; s = rng.uniform(0, 14); br = rng.uniform(1.1, 2.4) if k else 3.0
        db = (a - b - 0.05 * np.sin(r / 11 + k) + np.pi) % (2 * np.pi) - np.pi; quer = abs(db) * r; breit = br * (1 - st(s, l, r)) * st(s - 2, s + 8, r)
        dun = np.maximum(dun, st(breit + 0.55, breit - 0.35, quer) * (breit > 0.12))
    C = C * (1 - 0.86 * dun[..., None]); H -= 6 * dun; m = st(3.4, 1.8, r); C = C * (1 - 0.45 * m[..., None])
    leg('hirn', C, np.ones((h, w)), H, 0.86 + 0.1 * dun)


def risse():
    for name, br in (('riss1', 1.9), ('riss2', 1.15)):
        h, w = groesse(name); y, x = raster(h, w); t = x / w; lin = h / 2 + 3.0 * nd.gaussian_filter1d(rng.standard_normal(w), 28, mode='reflect') * 9 + 0.9 * nd.gaussian_filter1d(rng.standard_normal(w), 5) * 3
        b = br * st(0.02, 0.3, t) * st(0.98, 0.62, t) * (1 + 0.5 * nd.gaussian_filter1d(rng.standard_normal(w), 14)[None, :] * 7 * 0.4)
        b = np.broadcast_to(b, (h, w)); d = y - lin[None, :]; k = st(b + 0.7, b - 0.5, abs(d)) * (b > 0.1)
        # a second thread that runs beside it for a while; the light lip where fibres stand up
        l2 = lin + 3.2 + 1.6 * nd.gaussian_filter1d(rng.standard_normal(w), 22) * 6; b2 = 0.75 * st(0.3, 0.45, t) * st(0.85, 0.6, t); k2 = st(b2 + 0.6, b2 - 0.3, abs(y - l2[None, :])) * (b2 > 0.08)
        lipp = st(b + 2.6, b + 0.8, abs(d - 0.4)) * (b > 0.35) * 0.35; k = np.maximum(k, 0.8 * k2); hof = np.exp(-(d / (2.5 + b * 2.4))**2) * st(0.0, 0.8, b) * 0.22
        A = np.maximum(np.maximum(k * 0.96, lipp * (1 - k)), hof * (1 - k)); C = ton((196, 168, 124), (26, 18, 12), np.where(k > 0.25, 1, np.where(lipp > hof, 0.0, 0.8)))
        leg(name, C, A * rand(h, w, 2), -5 * k + 1.0 * lipp, np.full((h, w), 0.96))


def ast():
    h, w = groesse('ast'); y, x = raster(h, w); dx, dy = (x - w / 2) / 1.0, (y - h / 2) / 0.82; a = np.arctan2(dy, dx); r = np.hypot(dx, dy) * (1 + 0.05 * np.cos(2 * a + 0.7) + 0.03 * np.cos(5 * a)); n = rau(h, w, 6, False)
    q = r + 1.1 * n; ringe = 0.5 + 0.5 * np.sin(q * 1.35); C = ton((132, 78, 42), (70, 38, 20), 0.35 + 0.4 * ringe + 0.12 * rau(h, w, 0.7)); saum = st(30, 34.5, q) * st(41, 36, q); C = C * (1 - 0.62 * saum[..., None])
    riss = np.zeros((h, w))
    for b, l, br in ((0.4, 30, 1.5), (2.6, 25, 1.1), (4.4, 28, 1.2)): db = (a - b - 0.1 * np.sin(r / 6) + np.pi) % (2 * np.pi) - np.pi; bb = br * st(l, 3, r); riss = np.maximum(riss, st(bb + 0.6, bb - 0.3, abs(db) * r))
    C = C * (1 - 0.8 * riss[..., None]); A = st(39.5, 35, q) * 0.9; hof = np.exp(-clip(q - 36, 0, None) / 6.5) * 0.3 * (q > 36)
    leg('ast', np.where((A > 0.3)[..., None], C, np.array([112, 68, 36]) / 255), np.maximum(A, hof) * rand(h, w, 8), -3 * riss - 1.4 * saum + 0.5 * ringe * (q < 34), np.full((h, w), 0.8))


def harz():
    h, w = groesse('harz'); y, x = raster(h, w); H = np.zeros((h, w))
    for cx, cy, r, e in ((32, 21, 10, 1.0), (33, 35, 5.4, 2.1), (33.5, 48, 4.6, 1.25), (22, 14, 4.0, 1.0)): d = np.hypot(x - cx, (y - cy) / e) / r; H = np.maximum(H, np.sqrt(clip(1 - d * d, 0, 1)) * r * 0.75)
    H = nd.gaussian_filter(H, 0.9); A = st(0.6, 2.4, H); t = H / H.max(); C = ton((126, 62, 12), (236, 170, 62), t * 0.9 + 0.12 * rau(h, w, 3)); leg('harz', C, A * (0.72 + 0.2 * t), H * 1.3, np.full((h, w), 0.1))


def kanten():
    # the bevel along a sawn edge, rubbed light and nicked: the top of the cell (v 1) lies on the edge, there the surface bends away
    h, w = groesse('kante'); y, x = raster(h, w); n = 0.55 * nd.gaussian_filter1d(rng.standard_normal(w), 26, mode='wrap') * 9 + 0.45 * nd.gaussian_filter1d(rng.standard_normal(w), 4, mode='wrap') * 3.6
    b = 15.0 + 3.4 * n[None, :] + 1.2 * rau(h, w, 1.4); A = st(b + 5, b - 3, y) * (0.66 + 0.3 * st(-1, 1, fbm(h, w, 7, 3)))
    H = np.cumsum(np.broadcast_to(1.75 * st(17, 3, np.arange(h) + 0.5)[:, None], (h, w)), axis=0) + 0.3 * rau(h, w, 1.1); leg('kante', ton((178, 144, 98), (226, 198, 152), 0.5 + 0.3 * rau(h, w, 0.9)), A, H, np.full((h, w), 0.72))
    h, w = groesse('dichtung'); y, x = raster(h, w); d = (y - h / 2) / (h / 2); leg('dichtung', ton((14, 14, 15), (46, 46, 48), 0.5 - 0.9 * d + 0.1 * rau(h, w, 1)), st(0.98, 0.72, abs(d)), 3.4 * np.sqrt(clip(1 - d * d, 0, 1)), np.full((h, w), 0.48))
    h, w = groesse('fuge'); y, x = raster(h, w); d = abs(y - h / 2) + 0.8 * nd.gaussian_filter1d(rng.standard_normal(w), 6, mode='wrap')[None, :] * 3; leg('fuge', np.tile(np.array([18, 14, 10]) / 255, (h, w, 1)), st(5.4, 1.0, d) * 0.85, -3 * st(5, 1, d), np.full((h, w), 0.97))


# ---------------------------------------------------------------- dirt that runs and splashes ----------------------------------------------------------------
def schmutz():
    h, w = groesse('spritz'); y, x = raster(h, w); oben = 1 - y / h; g = fbm(h, w, 22, 4) * 0.13
    film = st(0.95, 0.0, oben + g) ** 2.2 * 0.62; D = np.zeros((h, w))
    for _ in range(1500):
        o = rng.random() ** 1.9; cy = h - 1 - o * (h - 8); cx = rng.uniform(0, w); r = rng.uniform(0.5, 1.2) if rng.random() < 0.8 else rng.uniform(1.4, 3.0); l = rng.uniform(1, 1.5)
        yy = np.arange(max(0, int(cy - r * l - 2)), min(h, int(cy + r * l + 3))); xx = np.arange(int(cx - r - 2), int(cx + r + 3)); d = np.hypot((xx - cx)[None, :], (yy - cy)[:, None] / l) / r; ix = np.ix_(yy, xx % w); D[ix] = np.maximum(D[ix], st(1.25, 0.7, d) * rng.uniform(0.45, 0.95))
    A = np.maximum(film, D * st(1.0, 0.8, oben)); C = ton((74, 60, 43), (122, 104, 78), 0.5 + 0.28 * fbm(h, w, 3, 2) - 0.2 * (D > film)); leg('spritz', C, A, 1.1 * D + 0.4 * film, np.full((h, w), 0.97))
    for name, f in (('lauf1', 1.0), ('lauf2', 0.8)):
        h, w = groesse(name); y, x = raster(h, w); t = y / h; A = np.zeros((h, w)); X0 = nd.gaussian_filter1d(rng.standard_normal(h), 40, mode='reflect') * 12
        for _ in range(15): cx = w / 2 + rng.normal(0, w * 0.2); b = rng.uniform(0.9, 5.5); l = rng.uniform(0.3, 1.0) ** 0.8; k = rng.uniform(0.2, 0.7); A = np.maximum(A, np.exp(-((x - cx - 1.2 * X0[:, None] * t) / b)**2) * st(l, l * 0.15, t) * k)
        A = A * (0.72 + 0.28 * st(-1.2, 1, nd.gaussian_filter(rng.standard_normal((h, w)), (9, 0.8)) * 6)) * st(0, 0.03, t); saum = np.exp(-((x - w / 2) / (w * 0.33))**4); leg(name, ton((36, 36, 27), (72, 72, 50), 0.4 + 0.25 * fbm(h, w, 8, 2, wrap=False)), A * saum * f, None, np.full((h, w), 0.86))
    for name in ('rost1', 'rost2'):
        h, w = groesse(name); y, x = raster(h, w); t = y / h; c = w / 2 + 1.6 * np.sin(t * 5 + rng.uniform(0, 6)) + nd.gaussian_filter1d(rng.standard_normal(h), 22)[:, None] * 8
        A = np.zeros((h, w))
        for cx, b, l, k in ((0, 5.5, 0.95, 0.75), (-5, 2.2, 0.6, 0.5), (6, 1.8, 0.75, 0.5), (1, 2.0, 1.0, 0.6)): A = np.maximum(A, np.exp(-((x - c - cx * st(0, 0.2, t)) / (b * (0.75 + 0.5 * t)))**2) * st(l, 0.02, t) * k)
        A = A * (0.8 + 0.2 * rau(h, w, 1.6, False)); leg(name, ton((84, 38, 16), (150, 84, 38), t * 0.6 + 0.3 + 0.12 * rau(h, w, 2, False)), A * rand(h, w, 2), None, np.full((h, w), 0.95))
    h, w = groesse('klecks'); y, x = raster(h, w); a = np.arctan2(y - 30, x - 30); r = np.hypot(x - 30, y - 30); R = 12 + 2.6 * np.cos(5 * a + 1) + 1.8 * np.cos(9 * a); A = st(R + 1, R - 1, r); d2 = np.hypot((x - 34) / 2.4, (y - 50) / 7); A = np.maximum(A, st(1.1, 0.8, d2)); kern = st(6.5, 3, np.hypot(x - 28, y - 29)); leg('klecks', ton((224, 222, 208), (76, 72, 52), kern * 0.9 + 0.06 * rau(h, w, 1)), A * 0.93, 1.6 * A, np.full((h, w), 0.7))


# ---------------------------------------------------------------- metal and pegs ----------------------------------------------------------------
def verbinder():
    def grund(name): h, w = groesse(name); y, x = raster(h, w); return h, w, x - w / 2, y - h / 2, np.hypot(x - w / 2, y - h / 2), np.arctan2(y - h / 2, x - w / 2)
    # countersunk heads: the ring of shadow of the hole, the plate, the recess
    for name, art in (('torx', 0), ('kreuz', 1)):
        h, w, dx, dy, r, a = grund(name); R = 18.5; b = a + 0.35
        if art == 0: q = r - (6.2 + 1.75 * np.cos(6 * b)); loch = st(0.8, -0.8, q)
        else: u, v = abs(dx * np.cos(0.6) + dy * np.sin(0.6)), abs(-dx * np.sin(0.6) + dy * np.cos(0.6)); loch = np.maximum(st(2.6, 1.4, v) * st(9.6, 7.6, u), st(2.6, 1.4, u) * st(9.6, 7.6, v)); loch = np.maximum(loch, st(4.4, 3.0, r))
        teller = st(R + 0.7, R - 0.7, r); dreh = 0.5 + 0.5 * np.sin(r * 2.4); C = ton((150, 148, 142), (196, 194, 188), 0.5 + 0.12 * dreh + 0.1 * rau(h, w, 1.2) + 0.25 * st(R - 3, R, r)) if art == 0 else ton((158, 146, 104), (206, 190, 138), 0.5 + 0.12 * dreh + 0.1 * rau(h, w, 1.2))
        C = C * (1 - 0.86 * loch[..., None]); hof = np.exp(-clip(r - R, 0, None) / 2.3) * (r > R - 0.5) * 0.82; A = np.maximum(teller, hof); C = np.where((r > R)[..., None], np.array([22, 16, 11]) / 255, C)
        H = 2.2 * st(R + 1.4, R - 1.0, r) + 0.1 * dreh - 5.5 * loch - 0.05 * r * teller; leg(name, C, A * st(31.5, 27, r), H, np.where(teller > 0.5, 0.34 + 0.4 * loch, 0.95))
    for name, alt in (('nagelalt', 1), ('nagel', 0)):
        h, w, dx, dy, r, a = grund(name); R = 17.5 + 0.9 * np.cos(2 * a + 1) + (0.8 * np.cos(5 * a) if alt else 0); teller = st(R + 0.8, R - 0.8, r); waff = np.maximum(st(0.35, 0.9, abs(np.sin(dx * 0.62))), st(0.35, 0.9, abs(np.sin(dy * 0.62)))) if not alt else 0.5 + 0.3 * rau(h, w, 2.2)
        C = ton((62, 34, 20), (132, 78, 44), 0.42 + 0.26 * rau(h, w, 1.8) + 0.12 * rau(h, w, 0.7)) if alt else ton((116, 118, 118), (178, 180, 180), 0.35 + 0.4 * waff + 0.08 * rau(h, w, 1)); hof = np.exp(-clip(r - R, 0, None) / 2.6) * 0.7; A = np.maximum(teller, hof); C = np.where((r > R)[..., None], np.array([38, 24, 14] if alt else [24, 18, 13]) / 255, C)
        leg(name, C, A * st(31.5, 27, r), 2.6 * st(R + 1.6, R - 2.4, r) + (0.7 * rau(h, w, 1.5) if alt else 0.5 * waff) * teller, np.where(teller > 0.5, 0.86 if alt else 0.44, 0.95))
    h, w, dx, dy, r, a = grund('bolzen'); sch = st(26.6, 25.2, r); b = (a + 0.25) % (np.pi / 3) - np.pi / 6; q = r * np.cos(b); sk = st(13.6, 12.6, q); fase = st(9.5, 13.0, r) * sk; C = ton((128, 131, 133), (184, 187, 189), 0.45 + 0.12 * rau(h, w, 2) + 0.35 * sk * (1 - fase) - 0.1 * (1 - sk)); hof = np.exp(-clip(r - 26, 0, None) / 1.8) * 0.75; C = np.where((r > 26)[..., None], np.array([20, 16, 12]) / 255, C); C = C * (1 - 0.6 * (st(15.4, 13.4, q) - sk))[..., None]
    leg('bolzen', C, np.maximum(sch, hof) * st(31.8, 28.5, r), 2.2 * st(27.4, 25.2, r) + 6.5 * st(14.2, 12.2, q) - 2.5 * fase, np.where(sch > 0.5, 0.42, 0.95))
    h, w, dx, dy, r, a = grund('dollen'); R = 21 + 0.7 * np.cos(4 * a) + 0.35 * np.cos(9 * a); t = st(R + 0.8, R - 0.8, r); ringe = 0.5 + 0.5 * np.sin((dx * 0.8 + dy * 0.6 + 0.012 * (dx * 0.6 - dy * 0.8)**2) * 1.5); C = ton((150, 108, 62), (206, 164, 106), 0.55 + 0.32 * ringe + 0.12 * rau(h, w, 0.7)); kr = st(1.0, 0.2, abs(dx * 0.6 - dy * 0.8 + 0.6 * np.sin(dx / 4))) * st(17, 9, r); C = C * (1 - 0.6 * kr[..., None]); hof = np.exp(-clip(r - R, 0, None) / 1.7) * 0.85; C = np.where((r > R)[..., None], np.array([30, 20, 12]) / 255, C); leg('dollen', C, np.maximum(t, hof) * st(31.5, 27, r), 2.4 * st(R + 1, R - 2.6, r) + 0.3 * ringe - 2 * kr, np.full((h, w), 0.85))


# ---------------------------------------------------------------- small finds ----------------------------------------------------------------
def poly(h, w, pts, ss=6):
    im = Image.new('L', (w * ss, h * ss), 0); ImageDraw.Draw(im).polygon([(x * ss, y * ss) for x, y in pts], fill=255); return np.asarray(im.resize((w, h), Image.LANCZOS), float) / 255


def strich(h, w, L, ss=6):
    im = Image.new('L', (w * ss, h * ss), 0); d = ImageDraw.Draw(im)
    for (x0, y0, x1, y1, b0, b1) in L:
        n = 14
        for i in range(n): t0, t1 = i / n, (i + 1) / n; b = b0 + (b1 - b0) * (t0 + t1) / 2; d.line([((x0 + (x1 - x0) * t0) * ss, (y0 + (y1 - y0) * t0) * ss), ((x0 + (x1 - x0) * t1) * ss, (y0 + (y1 - y0) * t1) * ss)], fill=255, width=max(1, int(round(b * ss))))
    return np.asarray(im.resize((w, h), Image.LANCZOS), float) / 255


def mit_schatten(A, C, k=0.42, sx=3, sy=3.4, s=2.6):
    """The thing's own soft shade beside it, in the same cell (black stays black whatever the tint)."""
    B = nd.shift(nd.gaussian_filter(A, s), (sy, sx), order=1) * k; o = A + B * (1 - A); return C * (A / np.maximum(o, 1e-4))[..., None], o


def blaetter():
    def blatt(name, umriss, rippen, stiel, sag=2.4):
        h, w = groesse(name); y, x = raster(h, w); A = poly(h, w, umriss); V = strich(h, w, rippen); d = nd.distance_transform_edt(A > 0.5)
        t = 0.6 + 0.12 * fbm(h, w, 9, 3, wrap=False) + 0.05 * rau(h, w, 0.8) + 0.14 * V - 0.24 * st(3.4, 0, d) * st(-0.2, 1, rau(h, w, 7, False)); C = ton((92, 84, 48), (236, 222, 160), t)
        fl = st(1.25, 1.9, fbm(h, w, 5, 2, wrap=False)); C = C * (1 - 0.5 * fl)[..., None]; Q = strich(h, w, stiel); A2 = np.maximum(A, Q); C = np.where((Q > A)[..., None], np.array([124, 96, 56]) / 255, C)
        H = sag * np.sin(x / w * 6.0 + 0.8) * np.cos(y / h * 4.4) + 1.5 * V + 1.2 * np.minimum(d, 6) / 6; C, A3 = mit_schatten(A2, C); leg(name, C, A3 * rand(h, w, 3), H * st(0, 0.6, A2), np.full((h, w), 0.72))
    mx = 64
    def achse(f, n=70, y0=14, y1=104):  # outline from a half width f(t), t from the tip (top) to the base
        li, re = [], []
        for i in range(n + 1): t = i / n; y = y0 + (y1 - y0) * t; b = f(t); k = 3.0 * np.sin(t * 2.4); re.append((mx + k + b, y)); li.append((mx + k - b * 0.96, y))
        return re + li[::-1]
    def adern(n, lang, y0=14, y1=104, hoch=0.62):
        L = [(mx + 3 * np.sin(2.4 * i / 12), y0 + (y1 - y0) * i / 12, mx + 3 * np.sin(2.4 * (i + 1) / 12), y0 + (y1 - y0) * (i + 1) / 12, 0.7 + i * 0.09, 0.8 + i * 0.09) for i in range(12)]
        for i in range(n):
            t = 0.16 + 0.76 * i / (n - 1); y = y0 + (y1 - y0) * t; b = lang(t); k = 3 * np.sin(t * 2.4)
            for s in (-1, 1): L.append((mx + k, y, mx + k + s * b, y - b * hoch, 0.85, 0.35))
        return L
    eiche = lambda t: (7 + 24 * np.sin(np.pi * min(1, t * 1.02) ** 0.86) ** 0.9) * (1 - 0.30 * (0.5 + 0.5 * np.cos(t * 2 * np.pi * 4.6 + 0.4))) * (1 - 0.35 * max(0, t - 0.72) / 0.28)
    blatt('blatt1', achse(eiche), adern(9, lambda t: eiche(t) * 0.84), [(66, 103, 68, 118, 1.7, 1.4)])
    birke = lambda t: 33 * np.sin(np.pi * t ** 0.62) ** 0.92 * (1 - 0.06 * ((t * 23) % 1)) + 0.6
    blatt('blatt2', achse(birke, 140), adern(8, lambda t: birke(t) * 0.86), [(66, 103, 70, 120, 1.4, 1.1)])
    apfel = lambda t: 31 * np.sin(np.pi * t ** 0.78) ** 0.72 * (1 - 0.035 * ((t * 30) % 1)) + 0.4
    blatt('blatt3', achse(apfel, 160), adern(8, lambda t: apfel(t) * 0.8, hoch=0.8), [(66, 103, 63, 121, 1.8, 1.5)])
    # maple: five lobes round the stalk's foot
    lob = [(-2.2, 31, 0.62), (-1.1, 48, 0.6), (0, 56, 0.6), (1.1, 48, 0.6), (2.2, 31, 0.62)]; P = []
    for i in range(361):
        a = np.pi * (-0.86 + 1.72 * i / 360); r = 17.0
        for c, l, b in lob: q = (a - c) / b; r = max(r, l * max(0, 1 - abs(q) ** 1.5) * (1 - 0.13 * (0.5 + 0.5 * np.cos(q * 9.4)) * (abs(q) > 0.12)))
        P.append((mx + r * np.sin(a), 74 - r * np.cos(a)))
    L = [(mx, 74, mx + 0.9 * l * np.sin(c), 74 - 0.9 * l * np.cos(c), 1.3, 0.4) for c, l, b in lob] + [(mx + 0.5 * l * np.sin(c), 74 - 0.5 * l * np.cos(c), mx + 0.72 * l * np.sin(c + s * 0.24), 74 - 0.72 * l * np.cos(c + s * 0.24), 0.6, 0.3) for c, l, b in lob for s in (-1, 1)]; blatt('blatt4', P, L, [(64, 74, 61, 119, 1.7, 1.4)])


def kleines():
    # clover: three leaflets with the pale V
    for name, n, gr, hell in (('klee', 1, 27, 1.0), ('klee2', 4, 15.5, 0.92)):
        h, w = groesse(name); y, x = raster(h, w); C = np.zeros((h, w, 3)); A = np.zeros((h, w)); H = np.zeros((h, w))
        orte = [(64, 66, 0.2)] if n == 1 else [(38, 40, 0.3), (88, 46, 1.2), (52, 90, 2.2), (96, 94, 0.7)]
        for ox, oy, o0 in orte:
            for k in range(3):
                b = o0 + k * 2 * np.pi / 3 + rng.uniform(-0.12, 0.12); g = gr * rng.uniform(0.92, 1.06); cx, cy = ox + np.cos(b) * g * 0.98, oy + np.sin(b) * g * 0.98; u = (x - cx) * np.cos(b) + (y - cy) * np.sin(b); v = -(x - cx) * np.sin(b) + (y - cy) * np.cos(b)
                r = np.sqrt((u / 1.0)**2 + (v / 0.9)**2) / g; kerbe = 0.12 * np.exp(-(v / (g * 0.16))**2) * (u > 0); a = st(1.0, 0.95, r + kerbe); vv = abs(abs(v) * 0.75 + u * 0.95 - g * 0.12); mark = st(g * 0.17, g * 0.05, vv) * st(1, 0.6, r); ader = st(0.8, 0.1, abs(v)) * 0.5 + 0.2 * st(0.75, 1, np.cos((u * 0.8 - abs(v)) * 1.05))
                c = ton((38, 68, 22), (92, 134, 48), 0.55 + 0.25 * (v / g) + 0.1 * rau(h, w, 2, False) + 0.18 * ader) * hell; c = c * (1 - 0.55 * mark[..., None]) + np.array([152, 178, 128]) / 255 * 0.55 * mark[..., None]; c = c * (0.7 + 0.3 * st(1.0, 0.75, r))[..., None]
                m = (a > A * 0.5)[..., None] & (a > 0.02)[..., None]; C = np.where(m, c, C); H = np.where(m[..., 0], 3.2 * (abs(v) / g) + 1.5 * (1 - r), H); A = np.maximum(A, a)
        if n > 1: C, A = mit_schatten(A, C, 0.55, 2, 3, 3)
        leg(name, C, A * rand(h, w, 3), H, np.full((h, w), 0.62))
    # a daisy from above
    h, w = groesse('bluemchen'); y, x = raster(h, w); C = np.zeros((h, w, 3)); A = np.zeros((h, w)); H = np.zeros((h, w))
    for lage in (0, 1):
        for k in range(21):
            b = (k + 0.5 * lage) * 2 * np.pi / 21 + rng.uniform(-0.05, 0.05); l = 56 * rng.uniform(0.9, 1.03) - 3 * lage; u = (x - 64) * np.cos(b) + (y - 64) * np.sin(b); v = -(x - 64) * np.sin(b) + (y - 64) * np.cos(b); br = 5.6 * st(4, 40, u) * st(l + 1, l - 9, u) ** 0.5 + 0.2; a = st(br + 0.8, br - 0.8, abs(v)) * (u > 8) * (u < l); c = ton((206, 206, 202), (250, 250, 247), 0.75 - 0.35 * (abs(v) / 5.5) + 0.25 * st(0.6, 1, np.cos(v * 1.9))); ro = st(l - 13, l, u) * 0.4 * rng.uniform(0.2, 1); c = c * (1 - ro[..., None] * np.array([0.05, 0.42, 0.25])); m = (a > 0.4)[..., None]; C = np.where(m, c * (0.84 + 0.16 * lage), C); A = np.maximum(A, a); H = np.where(m[..., 0], 1.6 * np.sqrt(clip(1 - (v / 6)**2, 0, 1)) + lage, H)
    r = np.hypot(x - 64, y - 64); T = np.zeros((h, w))
    for i in range(210): q = 19.0 * np.sqrt((i + 0.5) / 210); b = i * 2.39996; T = np.maximum(T, st(1.5, 0.5, np.hypot(x - 64 - q * np.cos(b), y - 64 - q * np.sin(b))))
    m = st(20.5, 19, r)[..., None]; C = C * (1 - m) + ton((188, 122, 6), (252, 214, 52), 0.3 + 0.6 * T) * m; A = np.maximum(A, m[..., 0]); H = np.where(m[..., 0] > 0.5, 7 * np.sqrt(clip(1 - (r / 21)**2, 0, 1)) + 1.2 * T, H); leg('bluemchen', C, A * rand(h, w, 3), H, np.full((h, w), 0.8))
    # plantain rosette
    h, w = groesse('wegerich'); y, x = raster(h, w); C = np.zeros((h, w, 3)); A = np.zeros((h, w)); H = np.zeros((h, w))
    for k in range(9):
        b = k * 2.4 + rng.uniform(-0.2, 0.2); l = rng.uniform(38, 57); u = (x - 64) * np.cos(b) + (y - 64) * np.sin(b); v = -(x - 64) * np.sin(b) + (y - 64) * np.cos(b); t = clip(u / l, 0, 1); br = 11.5 * np.sin(np.pi * clip((t - 0.12) / 0.88, 0, 1) ** 0.8) ** 0.8 + 1.6 * (t < 0.3); a = st(br + 0.8, br - 0.8, abs(v)) * (u > 0) * (u < l); rip = st(0.75, 1, np.cos(v / np.maximum(br, 1) * 7.5)); c = ton((48, 72, 26), (112, 142, 58), 0.5 + 0.22 * rip + 0.2 * v / 11 + 0.1 * rau(h, w, 3, False)) * (0.7 + 0.3 * k / 8); m = (a > 0.4)[..., None]; C = np.where(m, c, C); A = np.maximum(A, a); H = np.where(m[..., 0], 2 * rip + 2.4 * abs(v) / 11 + 0.4 * k, H)
    C, A = mit_schatten(A, C, 0.6, 2, 3, 3); leg('wegerich', C, A * rand(h, w, 3), H, np.full((h, w), 0.66))
    # pebbles: dome, own grain, the shade they stand in
    for i, (a0, b0, fr, c0, c1) in enumerate(((21, 16, 0.3, (96, 92, 84), (158, 152, 140)), (18, 18, 1.4, (120, 104, 82), (184, 164, 132)), (23, 14, 2.6, (84, 84, 86), (140, 142, 144)), (16, 13, 0.9, (142, 134, 120), (206, 200, 188)))):
        name = f'kiesel{i + 1}'; h, w = groesse(name); y, x = raster(h, w); dx, dy = x - 30, y - 29; u, v = dx * np.cos(fr) + dy * np.sin(fr), -dx * np.sin(fr) + dy * np.cos(fr); a = np.arctan2(v, u); r = np.sqrt((u / a0)**2 + (v / b0)**2) * (1 + 0.05 * np.cos(3 * a + i) + 0.03 * np.cos(5 * a)); A = st(1.03, 0.95, r); H = 13 * np.sqrt(clip(1 - r * r, 0, 1)) + 0.35 * rau(h, w, 0.9); C = ton(c0, c1, 0.5 + 0.18 * rau(h, w, 0.8) + 0.2 * fbm(h, w, 6, 2, wrap=False)); ader = st(0.9, 0.2, abs(u * 0.4 + v - 3 + 1.5 * np.sin(u / 5))) * (i in (1, 2)); C = C * (1 - 0.4 * ader[..., None]) + 0.4 * ader[..., None] * 0.85; C = C * (0.62 + 0.38 * st(1.0, 0.6, r))[..., None]; C, A = mit_schatten(A, C, 0.7, 2.2, 2.6, 2.6); leg(name, C, A * rand(h, w, 3), H, np.full((h, w), 0.78))
    # twigs, hay, bark
    for name, L in (('zweig1', [(8, 40, 90, 33, 4.6, 3.8), (90, 33, 170, 27, 3.8, 2.8), (170, 27, 246, 30, 2.8, 1.4), (92, 33, 142, 13, 2.4, 1.0), (150, 28.5, 204, 47, 2.2, 0.9), (200, 28, 228, 14, 1.4, 0.7)]), ('zweig2', [(10, 26, 100, 33, 5.2, 4.4), (100, 33, 176, 44, 4.4, 2.6), (176, 44, 244, 42, 2.6, 1.2), (70, 31, 104, 52, 2.0, 1.0), (140, 39, 190, 22, 2.3, 0.8)])):
        h, w = groesse(name); y, x = raster(h, w); A = strich(h, w, L); d = nd.distance_transform_edt(A > 0.4); H = 1.9 * np.sqrt(clip(d, 0, 4) * 1.6); C = ton((58, 42, 28), (142, 116, 86), 0.38 + 0.12 * d + 0.16 * nd.gaussian_filter(rng.standard_normal((h, w)), (0.8, 4)) * 5 - 0.5 * (nd.gaussian_filter(rng.standard_normal((h, w)), (4, 0.7)) * 5 > 1.9)); C, A = mit_schatten(A, C, 0.62, 1.6, 2.6, 1.8); leg(name, C, A * rand(h, w, 3), H, np.full((h, w), 0.9))
    h, w = groesse('heu'); L = []
    for _ in range(17): cx, cy, b, l = rng.uniform(50, 206), rng.uniform(16, 48), rng.normal(0, 0.42), rng.uniform(16, 74); L.append((clip(cx - l * np.cos(b), 5, w - 5), clip(cy - l * np.sin(b), 5, h - 5), clip(cx + l * np.cos(b), 5, w - 5), clip(cy + l * np.sin(b), 5, h - 5), rng.uniform(1.0, 2.0), rng.uniform(0.5, 1.2)))
    A = strich(h, w, L); C = ton((132, 112, 64), (214, 196, 136), 0.5 + 0.25 * nd.gaussian_filter(rng.standard_normal((h, w)), (0.7, 5)) * 6); C, A = mit_schatten(A, C, 0.55, 1.2, 2, 1.4); leg('heu', C, A * rand(h, w, 3), None, np.full((h, w), 0.8))
    h, w = groesse('rinde'); y, x = raster(h, w); n = nd.gaussian_filter(rng.standard_normal((h, w)), (1.6, 9), mode='wrap') * 11; A = st(-0.1, 0.35, 0.62 - abs(y / h - 0.5) * 1.75 - abs(x / w - 0.5) * 0.35 + 0.2 * nd.gaussian_filter(rng.standard_normal((h, w)), 5) * 12); C = ton((56, 40, 28), (150, 118, 86), 0.45 + 0.22 * n + 0.1 * rau(h, w, 0.8)); C, A = mit_schatten(A, C, 0.6, 2, 3, 2); leg('rinde', C, A * rand(h, w, 4), 2.2 * n, np.full((h, w), 0.93))
    # crumbs of soil
    h, w = groesse('krumen'); y, x = raster(h, w); H = np.zeros((h, w)); T = np.zeros((h, w))
    for _ in range(190):
        q = min(1, abs(rng.normal(0, 0.42))) * 58; b = rng.uniform(0, 6.28); cx, cy, r = 64 + q * np.cos(b), 64 + q * np.sin(b), rng.uniform(0.9, 2.4) if rng.random() < 0.82 else rng.uniform(2.6, 5.4); d = np.hypot(x - cx, (y - cy) * rng.uniform(0.9, 1.3)) / r; e = np.sqrt(clip(1 - d * d, 0, 1)) * r; m = e > H; H = np.where(m, e, H); T = np.where(m, rng.random(), T)
    A = st(0.1, 0.8, H); C = ton((44, 32, 22), (118, 92, 66), 0.3 + 0.35 * T + 0.09 * H + 0.1 * rau(h, w, 0.8)); C, A = mit_schatten(A, C, 0.6, 1.6, 2, 1.4); leg('krumen', C, A * rand(h, w, 3), H * 1.2, np.full((h, w), 0.96))
    h, w = groesse('puenktchen'); y, x = raster(h, w); A = np.zeros((h, w))
    for _ in range(46): cx, cy, r = rng.uniform(5, 59), rng.uniform(5, 59), rng.uniform(0.5, 1.7); A = np.maximum(A, st(1.2, 0.6, np.hypot(x - cx, y - cy) / r) * rng.uniform(0.4, 0.9))
    leg('puenktchen', np.tile(np.array([40, 34, 26]) / 255, (h, w, 1)), A, None, np.full((h, w), 0.95))
    # feather
    h, w = groesse('feder'); y, x = raster(h, w); t = clip((x - 6) / 116, 0, 1); my = 34 - 7 * np.sin(t * 1.9); b = 13.5 * np.sin(np.pi * clip((t - 0.13) / 0.87, 0, 1) ** 0.72) ** 0.72; o = y - my; br = np.where(o < 0, b * 0.72, b); fr = 1 - 0.25 * st(0.8, 1.0, np.cos((x + abs(o) * 1.3) * 0.33 + 2 * rau(h, w, 9, False))); A = st(br * fr + 0.8, br * fr - 0.8, abs(o)) * (t > 0.12) * (t < 1); rip = np.sin((x + abs(o) * 1.25) * 2.0); band = st(0.62, 0.68, t - abs(o) / 90) * st(0.86, 0.8, t); C = ton((112, 108, 102), (222, 218, 208), 0.62 + 0.13 * rip + 0.18 * st(12, 0, abs(o)) - 0.62 * band); kiel = st(1.4 - t, 0.4 - 0.5 * t, abs(o)) * (x > 5) * (t < 0.97); C = np.where((kiel > 0.3)[..., None], np.array([238, 230, 210]) / 255, C); A = np.maximum(A, kiel); C, A = mit_schatten(A, C, 0.45, 2, 3.4, 2.2); leg('feder', C, A * rand(h, w, 3), 1.2 * rip + 2.4 * kiel - 0.12 * abs(o), np.full((h, w), 0.7))
    # acorn lying
    h, w = groesse('eichel'); y, x = raster(h, w); b = 0.5; u = (x - 30) * np.cos(b) + (y - 29) * np.sin(b); v = -(x - 30) * np.sin(b) + (y - 29) * np.cos(b); nu = np.sqrt(((u - 5) / 16)**2 + (v / 9.4)**2); be = np.sqrt(((u + 9.5) / 8.5)**2 + (v / 11)**2); A1 = st(1.03, 0.95, nu); A2 = st(1.04, 0.95, be) * (u < -3.5); C = ton((108, 66, 26), (196, 146, 78), 0.5 + 0.2 * np.sin(v * 1.3) - 0.03 * v + 0.05 * rau(h, w, 1)); sch = 0.5 + 0.5 * np.sin(u * 1.9 + np.where(np.sin(v * 1.6) > 0, 1.57, 0)); C = np.where((A2 > 0.4)[..., None], ton((84, 66, 44), (152, 128, 92), 0.3 + 0.6 * sch), C); sp = st(1.6, 0.4, np.hypot(u - 21, v)); C = C * (1 - 0.6 * sp[..., None]); A = np.maximum(np.maximum(A1, A2), sp); H = np.maximum(9 * np.sqrt(clip(1 - nu * nu, 0, 1)), (10.5 * np.sqrt(clip(1 - be * be, 0, 1)) + 1.2 * sch) * (u < -3.5)); C, A = mit_schatten(A, C, 0.65, 2.4, 2.8, 2.2); leg('eichel', C, A * rand(h, w, 3), H, np.where(A2 > 0.4, 0.9, 0.3))
    # ant and spider from above
    def tier(name, teile, beine, c0, c1, zeichen=None):
        h, w = groesse(name); y, x = raster(h, w); A = strich(h, w, beine); C = np.tile(np.array(c0) / 255, (h, w, 1)); H = A * 1.2
        for cx, cy, rx, ry in teile: d = np.sqrt(((x - cx) / rx)**2 + ((y - cy) / ry)**2); m = st(1.04, 0.94, d); C = np.where((m > 0.4)[..., None], ton(c0, c1, 0.75 - 0.6 * d + 0.08 * rau(h, w, 1)), C); A = np.maximum(A, m); H = np.maximum(H, 7 * np.sqrt(clip(1 - d * d, 0, 1)))
        if zeichen is not None: C = zeichen(C, x, y)
        C, A = mit_schatten(A, C, 0.5, 1.6, 2.4, 1.8); leg(name, C, A * rand(h, w, 2), H, np.full((h, w), 0.35))
    B = []
    for s in (-1, 1): B += [(35, 32, 40, 32 + s * 13, 1.5, 1.1), (40, 32 + s * 13, 50, 32 + s * 19, 1.1, 0.7), (32, 32, 31, 32 + s * 14, 1.5, 1.1), (31, 32 + s * 14, 29, 32 + s * 25, 1.1, 0.7), (29, 32, 21, 32 + s * 12, 1.5, 1.1), (21, 32 + s * 12, 9, 32 + s * 21, 1.1, 0.7), (45, 32, 52, 32 + s * 8, 1.0, 0.8), (52, 32 + s * 8, 59, 32 + s * 5, 0.8, 0.6)]
    tier('ameise', ((14.5, 32, 8.5, 5.6), (24, 32, 2.0, 2.2), (32, 32, 6.4, 3.4), (44, 32, 5.4, 4.8)), B, (20, 14, 11), (92, 62, 46))
    B = []
    for s in (-1, 1):
        for b, l in ((0.55, 25), (1.15, 23), (1.85, 21), (2.55, 25)): kx, ky = 40 + 0.52 * l * np.cos(b), 32 + s * 0.6 * l * np.sin(b); B += [(40, 32, kx, ky, 2.3, 1.7), (kx, ky, 40 + l * np.cos(b) * 1.0, 32 + s * l * np.sin(b), 1.6, 0.8)]
    def kreuz(C, x, y): m = np.maximum(st(1.5, 0.6, abs(y - 32)) * st(8, 6, abs(x - 23)), st(1.5, 0.6, abs(x - 25)) * st(5, 3.5, abs(y - 32))) * 0.8; return C * (1 - m[..., None]) + np.array([232, 220, 190]) / 255 * m[..., None]
    tier('spinne', ((24, 32, 12.5, 9.8), (40, 32, 5.6, 4.6)), B, (70, 44, 24), (168, 118, 68), kreuz)
    # soft shade, a snail's trail, a blade for pictures, drops
    h, w = groesse('schatten'); y, x = raster(h, w); r = np.hypot(x - 32, y - 32) / 31; leg('schatten', np.zeros((h, w, 3)), clip(1 - r * r, 0, 1) ** 1.6 * (1 - 0.25 * r) * 0.8, None, np.full((h, w), 1.0))
    h, w = groesse('schnecke'); y, x = raster(h, w); t = x[0] / w; m = 32 + 13 * np.sin(t * 7.2 + 0.4) + 5 * np.sin(t * 17 + 1); b = 5.2 * st(0.0, 0.06, t) * st(1.0, 0.93, t); d = abs(y - m[None, :]) / np.sqrt(1 + (np.gradient(m) ** 2))[None, :]; inn = st(b + 0.8, b - 0.6, d) * (b > 0.4); saum = np.exp(-((d - b + 0.9) / 0.9)**2) * (b > 0.4); br = st(-1.1, 0.4, nd.gaussian_filter(rng.standard_normal((h, w)), (3, 9)) * 14 + 0.5); leg('schnecke', np.tile(np.array([222, 226, 224]) / 255, (h, w, 1)), (0.2 * inn + 0.24 * saum) * (0.25 + 0.75 * br), 1.8 * inn + 0.3 * rau(h, w, 1.6) * inn, np.full((h, w), 0.13))
    h, w = groesse('halm'); y, x = raster(h, w); t = 1 - y / h; b = 25 * (1 - t ** 2.2) * st(1, 0.96, t); a = st(b + 1, b - 1, abs(x - 32 - 5 * t * t)); leg('halm', ton((44, 70, 22), (142, 168, 72), 0.25 + 0.6 * t + 0.14 * np.cos((x - 32) / 25 * 9) + 0.05 * rau(h, w, 1)), a, 2.4 * np.cos((x - 32) / 25 * 9) + 5 * abs(x - 32) / 25, np.full((h, w), 0.6))
    h, w = groesse('tropfen'); y, x = raster(h, w); H = np.zeros((h, w))
    for cx, cy, r in ((20, 20, 9.5), (43, 15, 5.5), (45, 38, 11), (19, 46, 6.2), (31, 32, 3.4), (30, 55, 4.2), (55, 55, 3.2), (9, 33, 3.0), (55, 25, 2.4), (33, 8, 2.6)): d = np.hypot(x - cx, y - cy) / r; H = np.maximum(H, np.sqrt(clip(1 - d * d, 0, 1)) * r * 0.62)
    A = st(0.15, 0.9, H); C = ton((26, 28, 30), (150, 158, 164), st(0.1, 0.9, H / 6.5) * 0.5); leg('tropfen', C, A * (0.34 + 0.2 * st(3, 0, H)), H * 1.7, np.full((h, w), 0.05))


def graeser():
    # a tuft seen from the side: many fine blades from a broad foot, nearly upright, tips bending over; the back ones darker (1.5 to 2.7 mm wide)
    for name, n, seed in (('gras1', 30, 1), ('gras2', 24, 2)):
        h, w = groesse(name); y, x = raster(h, w); C = np.zeros((h, w, 3)); A = np.zeros((h, w)); H = np.zeros((h, w)); q = np.random.default_rng(seed)
        for k in range(n):
            f = 64 + q.normal(0, 15); nei = q.normal(0, 0.13) + (f - 64) * 0.007; l = q.uniform(58, 124) * (0.74 + 0.26 * k / n); bi = q.uniform(0.0, 0.6) * (1 if q.random() < 0.5 + 0.5 * np.tanh(nei * 6) else -1); br = q.uniform(1.25, 2.3)
            t = clip((h - 1 - y) / l, 0, 1.001); mitte = f + l * (nei * t + 0.4 * bi * t ** 2.4); b = br * (1 - t ** 2.2) * st(0, 0.05, t + 0.05); d = (x - mitte) / np.sqrt(1 + (nei + 0.96 * bi * t ** 1.4) ** 2); a = st(b + 0.6, b - 0.5, abs(d)) * (t < 1) * (b > 0.2)
            g = 0.18 + 0.62 * t + 0.32 * k / n + 0.14 * (d / br) + q.uniform(-0.12, 0.12); c = ton((52, 78, 26), (158, 192, 86), g); sp = st(0.8, 1.0, t) * (q.uniform(0.2, 0.9) if q.random() < 0.3 else 0); c = c * (1 - sp[..., None]) + np.array([186, 172, 104]) / 255 * sp[..., None]
            m = a > 0.35; C = np.where(m[..., None], c, C); H = np.where(m, 0.55 * abs(d) / br + 0.2 * k / n, H); A = np.maximum(A, a)
        A[:, :2] = A[:, -2:] = 0; A[:2] = 0; leg(name, C, A, H, np.full((h, w), 0.58))
    h, w = groesse('loewe'); y, x = raster(h, w); C = np.zeros((h, w, 3)); A = np.zeros((h, w)); H = np.zeros((h, w))
    for k in range(11):
        b = k * 2.4 + rng.uniform(-0.2, 0.2); l = rng.uniform(20, 29); u = (x - 32) * np.cos(b) + (y - 32) * np.sin(b); v = -(x - 32) * np.sin(b) + (y - 32) * np.cos(b); t = clip(u / l, 0, 1); br = (1.0 + 5.2 * t ** 0.9 * st(1.02, 0.8, t)) * (0.62 + 0.38 * (((t * 5.2) % 1) ** 0.8)); a = st(br + 0.7, br - 0.7, abs(v)) * (u > 0) * (u < l); c = ton((46, 72, 24), (112, 146, 56), 0.5 + 0.25 * v / 5 + 0.25 * st(0.8, 0.2, abs(v))) * (0.72 + 0.28 * k / 10); m = a > 0.4; C = np.where(m[..., None], c, C); A = np.maximum(A, a); H = np.where(m, 1.6 * abs(v) / 4 + 0.3 * k, H)
    C, A = mit_schatten(A, C, 0.55, 1.4, 2, 1.8); leg('loewe', C, A * rand(h, w, 2), H, np.full((h, w), 0.64))


def alles():
    moose(); algen(); flechten(); hirn(); risse(); ast(); harz(); kanten(); schmutz(); verbinder(); blaetter(); kleines(); graeser()


def packen():
    # colour beyond the edge: the nearest covered pixel's, inside each cell (no dark fringe in the smaller sizes)
    C = COL.copy()
    for n, (x, y, w, h, _) in CELLS.items():
        a = ALP[y:y + h, x:x + w]; c = C[y:y + h, x:x + w]; m = a > 0.06
        if not m.any() or m.all(): continue
        i = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); f = c[i[0], i[1]]; g = np.stack([nd.gaussian_filter(f[..., k], 2) for k in range(3)], -1); C[y:y + h, x:x + w] = np.where(m[..., None], c, g)
    N = np.zeros((S, S, 3)); N[..., 0] = N[..., 1] = 0.5; N[..., 2] = ROU
    for n, (x, y, w, h, _) in CELLS.items():
        H = nd.gaussian_filter(HGT[y:y + h, x:x + w], 0.45); gy, gx = np.gradient(H); nx, ny = -gx * 0.62, gy * 0.62; l = np.sqrt(nx * nx + ny * ny + 1); N[y:y + h, x:x + w, 0] = 0.5 + 0.5 * nx / l; N[y:y + h, x:x + w, 1] = 0.5 + 0.5 * ny / l
    return np.dstack([C, ALP]), N


def zellen_js():
    s = '// natur-nah: the cells of the picture sheet nah/nah_col.webp – written by tools/garten/nah_bilder.py, do not edit.\n// name: [u0, v0, u1, v1, width m, height m] (v from the bottom, as three.js counts)\n'
    s += 'export const NAHZELLEN = {\n'
    for n, (x, y, w, h, m) in CELLS.items(): s += f"  {n}: [{x / S:g}, {1 - (y + h) / S:g}, {(x + w) / S:g}, {1 - y / S:g}, {m:g}, {round(m * h / w, 5):g}],\n"
    return s + '};\n'


if __name__ == '__main__':
    alles(); C, N = packen(); os.makedirs(OUT, exist_ok=True)
    im = Image.fromarray((clip(C, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA'); im.save(os.path.join(OUT, 'nah_col.webp'), quality=90, method=6, exact=True, alpha_quality=96)
    nm = Image.fromarray((clip(N, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB'); nm.save(os.path.join(OUT, 'nah_nrm.webp'), quality=92, method=6)
    open(os.path.join(ROOT, 'viz3', 'src', 'render', 'nah_zellen.js'), 'w').write(zellen_js())
    print({f: os.path.getsize(os.path.join(OUT, f)) for f in os.listdir(OUT)})
    if '--blick' in sys.argv:
        f = sys.argv[sys.argv.index('--blick') + 1]; g = np.full((S, S, 3), 0.62); a = C[..., 3:4]; L = np.array([-0.5, 0.6, 0.62]); L /= np.linalg.norm(L); n = N[..., :2] * 2 - 1; nz = np.sqrt(clip(1 - (n**2).sum(-1), 0, 1)); d = clip(n[..., 0] * L[0] + n[..., 1] * L[1] + nz * L[2], 0, 1) / L[2]; q = g * (1 - a) + C[..., :3] * (0.35 + 0.65 * d)[..., None] * a
        Image.fromarray((clip(q, 0, 1) * 255).astype(np.uint8)).save(f)
