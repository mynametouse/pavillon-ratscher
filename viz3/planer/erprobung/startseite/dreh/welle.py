"""welle.py: from one garden to the next, in a wave that runs over the ground from the house outwards: two pictures of the same camera, and for every pixel the place on the ground it shows"""
import math
import numpy as np
from PIL import Image
from bahn import SX, cl, oben
from drehen import MITTE, radius
from ort import H, PAKET, W
FERTIG = 35.9  # (metres: from here on the new garden has the whole picture)


def ebene():
    """the ground as a plane z = a + b x + c y, fitted inside the plot"""
    g = PAKET['gelaende']; z = np.array(g['z'], float).reshape(g['ny'], g['nx']) / 100.; X, Y = np.meshgrid(g['x0'] + np.arange(g['nx']) * g['schritt'], g['y0'] + np.arange(g['ny']) * g['schritt'])
    m = (abs(X) < 24) & (abs(Y) < 19); return np.linalg.lstsq(np.c_[np.ones(m.sum()), X[m], Y[m]], z[m], rcond=None)[0]


K = ebene()


def boden(t, w=W // 4, h=H // 4):
    p, q, fov, _ = oben(t); p, q = np.array(p, float), np.array(q, float); f = q - p; f /= np.linalg.norm(f); r = np.cross(f, [0, 0, 1.]); r /= np.linalg.norm(r); u = np.cross(r, f); k = math.tan(math.radians(fov) / 2)
    X, Y = np.meshgrid(((np.arange(w) + .5) / w * 2 - 1 - 2 * SX) * k * W / H, (1 - (np.arange(h) + .5) / h * 2) * k); D = f[None, None] + X[..., None] * r + Y[..., None] * u
    n = D[..., 2] - K[1] * D[..., 0] - K[2] * D[..., 1]; s = (K[0] + K[1] * p[0] + K[2] * p[1] - p[2]) / np.where(abs(n) < 1e-6, -1e-6, n); s = np.where(s <= 0, 1e4, s)
    return p[0] + s * D[..., 0], p[1] + s * D[..., 1]


def welle(alt, neu, take, t):
    r = radius(take, t)
    if r >= FERTIG: return neu
    X, Y = boden(t); d = np.hypot(X - MITTE[0], Y - MITTE[1]); v = np.clip((r - d) / 3.5 + .5, 0, 1); gross = lambda A: Image.fromarray(np.clip(A * 255, 0, 255).astype('uint8')).resize((W, H), Image.BICUBIC)
    o = np.asarray(Image.composite(neu, alt, gross(v * v * (3 - 2 * v))), 'float32')
    s = np.asarray(gross(np.exp(-((r - d - .4) / 1.1) ** 2) * .34 * cl(r / 3) * cl((FERTIG - r) / 6)), 'float32')[..., None] / 255  # (a bright seam runs ahead)
    return Image.fromarray(np.clip(o + (255 - o) * s * np.array([1., .96, .78]), 0, 255).astype('uint8'))
