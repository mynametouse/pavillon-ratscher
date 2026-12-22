#!/usr/bin/env python3
"""natur-wege: the grain of gravel, chippings, bark and soil for the free forms (viz3/src/gbau/gb_weg3d.js) from CC0 scans of Poly Haven.

    python3 tools/garten/weg_bilder.py <folder with the 2k maps> [<out folder>]

Per covering a piece of about a metre is cut from the scan (diffuse, normal gl, displacement; 2k), its broad lights and darks are taken off (what repeats must
not show; the broad tones come back in the garden, from the place), its edges are led into each other – at every spot the higher grain wins, so no
half-transparent stones – and it is written as <name>_col.webp (alpha: the height, 0.35 … 1) and <name>_nrm.webp, 512 px. Sources: QUELLE.md beside them."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter

# name: (asset, metres the scan covers, metres to keep, brightness, warmth, contrast)
ART = {
    'kies': ('gravel_floor_02', 2.0, 1.1, 1.0, 0.035, 1.0),
    'splitt': ('gravel_floor_03', 2.5, 1.15, 1.35, 0.0, 1.05),
    'mulch': ('yellow_flower_mulch', 2.0, 1.2, 1.12, 0.03, 1.08),
    'erde': ('farm_soil', 2.0, 1.4, 1.1, 0.0, 0.95),
}
N, M = 512, 72  # the picture, and how many pixels of it are led into the other side


def karte(p, w, h):
    return Image.open(p).crop((0, 0, w, w)).resize((N + M, N + M), Image.LANCZOS)


def lin(a):
    return np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)


def srgb(a):
    a = np.clip(a, 0, 1)
    return np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)


def weich(a, r):
    # a wide blur that wraps round
    f = np.fft.rfft2(a)
    y, x = np.fft.fftfreq(a.shape[0])[:, None], np.fft.rfftfreq(a.shape[1])[None, :]
    return np.fft.irfft2(f * np.exp(-2 * (np.pi * r) ** 2 * (x * x + y * y)), a.shape)


def nahtlos(L, H):
    """L: arrays (N+M, N+M, k), H: the height; both edges led into each other, the higher grain wins"""
    for ax in (1, 0):
        def teil(a, s):
            return a[:, s] if ax == 1 else a[s, :]
        t = np.linspace(0, 1, M)
        t = (t * t * (3 - 2 * t))
        t = t[None, :] if ax == 1 else t[:, None]
        a, b = teil(H, slice(0, M)), teil(H, slice(N, N + M))
        # weight of the near side (0 at the very edge, where the far side goes on)
        w = 1 / (1 + np.exp(-((a - b) * 30 + (t - 0.5) * 26)))
        out = []
        for q in L + [H]:
            ww = w[..., None] if q.ndim == 3 else w
            neu = q.copy()
            m = teil(q, slice(0, M)) * ww + teil(q, slice(N, N + M)) * (1 - ww)
            if ax == 1:
                neu[:, :M] = m
            else:
                neu[:M, :] = m
            out.append(neu[:, :N] if ax == 1 else neu[:N, :])
        L, H = out[:-1], out[-1]
    return L, H


def main(src, dst):
    os.makedirs(dst, exist_ok=True)
    for name, (asset, m, behalte, hell, warm, kontrast) in ART.items():
        def p(k):
            for e in ('jpg', 'png'):
                f = os.path.join(src, f'{asset}_{k}.{e}')
                if os.path.exists(f):
                    return f
            raise SystemExit('missing ' + asset + '_' + k)
        w0 = Image.open(p('diff')).size[0]
        w = int(w0 * behalte / m * (N + M) / N)
        w = min(w, w0)
        C = lin(np.asarray(karte(p('diff'), w, w).convert('RGB'), float) / 255)
        G = np.asarray(karte(p('nor'), w, w).convert('RGB'), float) / 255 * 2 - 1
        D = Image.open(p('disp'))
        a = np.asarray(D, float)
        a = a[..., 0] if a.ndim == 3 else a
        a = (a - a.min()) / max(1e-9, a.max() - a.min())
        H = np.asarray(Image.fromarray((a * 65535).astype('uint16')).convert('I;16').crop((0, 0, w, w)).resize((N + M, N + M), Image.BILINEAR), float) / 65535
        if name == 'mulch':
            # the yellow petals on it become bark
            hell_ = C.mean(axis=2)
            gelb = np.clip((np.minimum(C[..., 0], C[..., 1]) - C[..., 2]) / np.maximum(hell_, 1e-3) - 0.62, 0, 0.25) * 4
            gelb = np.asarray(Image.fromarray((gelb * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(0.8)), float) / 255
            rinde = np.median(C.reshape(-1, 3), axis=0)
            C = C * (1 - gelb[..., None]) + (rinde * (np.minimum(hell_, 0.16) / rinde.mean())[..., None]) * gelb[..., None]
        # the grain's own height: without the broad ups and downs of the ground, spread evenly between 0 and 1
        (C, G), H = nahtlos([C, G], H)
        H = H - weich(H, 26)
        r = np.argsort(np.argsort(H.ravel())).reshape(H.shape) / (H.size - 1)
        H = 0.55 * r + 0.45 * np.clip((H - np.percentile(H, 1)) / (np.percentile(H, 99) - np.percentile(H, 1)), 0, 1)
        L = C.mean(axis=2)
        C = C * (L.mean() / np.maximum(1e-4, weich(L, 26 if name == 'erde' else 48)))[..., None] ** 0.85
        mi = C.mean(axis=(0, 1))
        C = mi + (C - mi) * kontrast
        C = C * hell * np.array([1 + warm, 1, 1 - warm * 1.6])
        rgb = (srgb(C) * 255 + 0.5).clip(0, 255).astype('uint8')
        al = ((0.35 + 0.65 * H) * 255 + 0.5).clip(0, 255).astype('uint8')
        Image.fromarray(np.dstack([rgb, al]), 'RGBA').save(os.path.join(dst, name + '_col.webp'), quality=84, alpha_quality=70, method=6)
        G = G / np.maximum(1e-6, np.linalg.norm(G, axis=2, keepdims=True))
        Image.fromarray(((G * 0.5 + 0.5) * 255 + 0.5).clip(0, 255).astype('uint8'), 'RGB').save(os.path.join(dst, name + '_nrm.webp'), quality=82, method=6)
        print(name, 'mean', (srgb(C.mean(axis=(0, 1))) * 255).round().astype(int), [os.path.getsize(os.path.join(dst, name + e)) // 1024 for e in ('_col.webp', '_nrm.webp')], 'KB')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'viz3', 'extra', 'natur-wege', 'dist', 'natur'))
