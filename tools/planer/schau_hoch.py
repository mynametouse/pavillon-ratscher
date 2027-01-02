#!/usr/bin/env python3
"""schau_hoch.py <folder with the drawn pictures of the product film> [chapter,chapter | alles | fuegen] [--probe]: the upright film of the loading screen for phones (viz3/planer/schau.js;
docs/planer/tempo.md, „Der hochkante Film“). Falko, 2.1.2027, on his phone: „… im Querformat und schwer zu sehen und viel zu klein … Man denkt, das würde schon losgehen.“
So there is nothing of the program in it, no button and no pointer: only the garden, and a fingertip where something is done by hand. Out come
    viz3/planer/schau/hoch.mp4          720 × 960, 30 a second, without sound, at most 2.2 MB, a key frame where each chapter begins
    viz3/planer/schau/hoch/<id>.webp    540 × 720, a picture of each chapter, for a slow net and for who wants no moving pictures
    viz3/planer/schau_kapitel.js        HOCH: when each chapter begins
The pictures it is made of are drawn ones: those of the product film (<folder>/bilder2, bilder: 1920 × 1080, cut upright out of the middle) and those drawn upright for it
(<folder>/hoch/<scene>/: viz3/test/film_hoch.py). Each chapter is kept as <folder>/hoch/<id>.mp4, so that one of them can be made anew alone; `fuegen` only joins them.
What counts stands in the middle third: on a first visit the same film is cut to a strip of 351 × 220."""
import glob, json, math, os, re, subprocess, sys, tempfile
import cv2, numpy as np

HIER = os.path.dirname(os.path.abspath(__file__)); PLANER = os.path.join(HIER, '..', '..', 'viz3', 'planer'); ZIEL = os.path.join(PLANER, 'schau')
B, H, FPS, GROSS = 720, 960, 30, 2.16e6  # (bytes)
A = [a for a in sys.argv[1:] if not a.startswith('--')]; W = A[0] if A else ''; NUR = A[1] if len(A) > 1 else 'alles'; PROBE = '--probe' in sys.argv
ROH = os.path.join(W, 'hoch')


# ---- a picture, its light, where one looks at it from ----
def weich(k): k = min(1.0, max(0.0, k)); return k * k * (3 - 2 * k)
def aus(k): k = min(1.0, max(0.0, k)); return 1 - (1 - k) ** 3
_c = {}
def lies(name, n):
    """a drawn picture: of this film, else of the product film's last version, else the one before"""
    k = (name, n)
    if k not in _c:
        if len(_c) > 6: _c.pop(next(iter(_c)))
        f = next((f for f in (f'{ROH}/{name}/{n:04d}.jpg', f'{W}/bilder2/film_produkt/{name}/{n:04d}.jpg', f'{W}/bilder/film_produkt/{name}/{n:04d}.jpg', f'{W}/bilder/film_produkt/held/{name}.jpg') if os.path.exists(f)), None)
        if not f: sys.exit(f'there is no picture {n} of {name}')
        _c[k] = cv2.imread(f)
    return _c[k]
def schnitt(im, x, y, b):
    """the upright part of a picture whose upper left corner is (x, y) and which is b wide, in lines of a picture 1080 high (a drawn one may be larger)"""
    f = im.shape[0] / 1080; s = B / (b * f); M = np.float32([[s, 0, -x * f * s], [0, s, -y * f * s]])
    if s < 0.8: im = cv2.GaussianBlur(im, (0, 0), 0.42 / s)
    return cv2.warpAffine(im, M, (B, H), flags=cv2.INTER_LINEAR if s < 0.8 else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
yy, xx = np.mgrid[0:H, 0:B].astype(np.float32); RAND = np.clip(((xx - B / 2) / (B * 0.72)) ** 2 + ((yy - H / 2) / (H * 0.70)) ** 2, 0, 1.4)[..., None]
LICHT = {  # gamma, contrast, colour, warm lights, glow (how much, from where), darker at the edge (tools/film/produkt/bild.py: LOOK, the same numbers)
    'tag': (0.80, 0.30, 1.10, 0.020, 0.10, 0.80, 0.10), 'gold': (0.94, 0.30, 1.12, 0.035, 0.20, 0.72, 0.16), 'winter': (0.80, 0.30, 1.05, 0.0, 0.10, 0.80, 0.14), 'abend': (0.96, 0.26, 1.20, 0.05, 0.42, 0.60, 0.18)}
def licht(im, name):
    g, s, bunt, warm, glanz, ab, rand = LICHT[name]; x = np.arange(256, dtype=np.float32) / 255; y = x ** g; y = np.clip(y + s * (y - 0.5) * (1 - np.abs(2 * y - 1)), 0, 1)
    y = cv2.LUT(im, (y * 255 + 0.5).astype(np.uint8)).astype(np.float32); l = y @ np.float32([0.114, 0.587, 0.299]); y = l[..., None] + (y - l[..., None]) * bunt
    if warm: w = np.clip((y.max(2, keepdims=True) - 110) / 145, 0, 1) * warm; y = y * (1 + w * np.float32([-1.0, 0.12, 0.9]))
    q = cv2.resize(np.clip(y, 0, 255), (B // 4, H // 4), interpolation=cv2.INTER_AREA); h = np.clip((q.max(2, keepdims=True) - ab * 255) / ((1 - ab) * 255), 0, 1) * q; h = cv2.GaussianBlur(h, (0, 0), 5) * 0.6 + cv2.GaussianBlur(h, (0, 0), 15) * 0.4
    h = cv2.resize(h, (B, H), interpolation=cv2.INTER_LINEAR) * glanz; y = 255 - (255 - np.clip(y, 0, 255)) * (255 - np.clip(h, 0, 255)) / 255
    return np.clip(y * (1 - rand * RAND), 0, 255).astype(np.uint8)
def misch(a, b, k): return a if k <= 0 else b if k >= 1 else cv2.addWeighted(a, 1 - k, b, k, 0)
def zug(P, t):
    """values that change softly: [(second, value, value …)]"""
    if t <= P[0][0]: return P[0][1:]
    for a, b in zip(P, P[1:]):
        if t < b[0]: k = weich((t - a[0]) / (b[0] - a[0])); return tuple(u + (v - u) * k for u, v in zip(a[1:], b[1:]))
    return P[-1][1:]


# ---- a fingertip ----
def finger(im, x, y, k=1.0, druck=0.0, weite=None):
    """a soft round mark at (x, y): k how much of it is seen, druck 0 … 1 how firmly it lies on the glass, weite 0 … 1 the ring that runs off when it touches down"""
    if k <= 0: return im
    r = 37 - 7 * druck; x0, y0 = int(max(0, x - 110)), int(max(0, y - 110)); x1, y1 = int(min(B, x + 110)), int(min(H, y + 110))
    if x1 <= x0 or y1 <= y0: return im
    u, v = xx[y0:y1, x0:x1], yy[y0:y1, x0:x1]; d = np.hypot(u - x, v - y); q = im[y0:y1, x0:x1].astype(np.float32)
    s = np.exp(-(np.clip(d - r + 4, 0, None) / 11) ** 2) * (0.26 + 0.14 * druck) * k; q *= (1 - s)[..., None]  # (its shadow)
    a = np.clip(r - d + 0.5, 0, 1) * (0.42 + 0.16 * druck) * k; q += (255 - q) * a[..., None]
    a = np.exp(-((d - r + 1.6) / 1.9) ** 2) * 0.95 * k; q += (255 - q) * a[..., None]
    if weite is not None and 0 < weite < 1: a = np.exp(-((d - r - 44 * aus(weite)) / 2.6) ** 2) * 0.8 * (1 - weite) * k; q += (255 - q) * a[..., None]
    im[y0:y1, x0:x1] = np.clip(q, 0, 255).astype(np.uint8); return im
def spur(name):
    f = next(f for f in (f'{ROH}/{name}_punkt.json', f'{W}/bilder2/film_produkt/{name}_punkt.json') if os.path.exists(f)); return json.load(open(f))


# ==== the chapters: seconds, the second their picture is taken from, function(t) → picture ====
def welle(vorher, nachher, fern, k, breit, glanz):
    """one garden runs over the other, from where the distances `fern` are measured, with a soft light on its rim"""
    r = -breit + (1 + 2 * breit) * k; a = np.clip((r - fern) / breit, 0, 1); a = (a * a * (3 - 2 * a))[..., None]; y = vorher.astype(np.float32) * (1 - a) + nachher.astype(np.float32) * a
    if glanz: y = y + np.exp(-((fern - r) / (breit * 0.55)) ** 2)[..., None] * glanz * min(1, 5 * k, 5 * (1 - k)) * np.float32([205, 232, 255]) * (0.42 + y / 520)
    return np.clip(y, 0, 255).astype(np.uint8)
def waechst(t, ab=0.4):
    """a garden comes onto the empty lawn, drawn with everything in it growing (hoch.js, scene `w`): behind the front of the wave lies the ground of the new garden, before it the lawn of today;
    what has come to rest is taken from one picture of the whole, out of many samples"""
    v, f = ganz('w_vorher'), ganz('w_fertig'); s = t - ab
    if s <= 10 / 30: return licht(v, 'tag')
    if s >= 106 / 30 + 0.02: return licht(f, 'tag')
    n = min(53.0, max(5.0, s * 15)); i = min(52, int(n)); k = n - i; q = misch(ganz('w', 2 * i), ganz('w', 2 * i + 2), k); m = misch(ferne(2 * i), ferne(2 * i + 2), k) * 32.0
    a = stufe((12.5 * (s - 0.04) - m) / 2.8); b = stufe((s - m / 12.5 - 1.3) / 0.3); y = v * (1 - a) + q * a; y = y * (1 - b) + f * b; return licht(np.clip(y, 0, 255).astype(np.uint8), 'tag')
def stufe(k): k = np.clip(k, 0, 1); return (k * k * (3 - 2 * k))[..., None]
def ganz(name, n=None):
    """a picture drawn upright, in the size of the film"""
    k = ('ganz', name, n)
    if k not in _c:
        if len(_c) > 8: _c.pop(next(q for q in _c if q[1] not in ('w_vorher', 'w_fertig')))
        f = f'{ROH}/{name}.jpg' if n is None else f'{ROH}/{name}/{n:04d}.jpg'; im = cv2.imread(f); _c[k] = cv2.resize(im, (B, H), interpolation=cv2.INTER_AREA) if im is not None else sys.exit(f'{f} is not there: viz3/test/film_hoch.py')
    return _c[k]
def ferne(n): return cv2.GaussianBlur(cv2.resize(cv2.imread(f'{ROH}/w_m/{n:04d}.png', cv2.IMREAD_UNCHANGED)[..., 0].astype(np.float32) / 255, (B, H), interpolation=cv2.INTER_AREA), (0, 0), 2)
def gehen(t):
    """up the steps, into the garden"""
    n = 22 + int(round(t * FPS)); return licht(schnitt(lies('f1', min(144, n)), 470 + 10 * t, 0, 810), 'tag')
def baum(t):
    """a tree is taken along"""
    j = min(84, max(3, 3 + int(round((t - 0.35) * FPS)))); P = spur('g1'); x, y, b = zug([(0.9, 505, 120, 720), (2.5, 640, 60, 720)], t); im = licht(schnitt(lies('g1', j), x, y, b), 'tag'); p = P[min(84, j)]; s = B / b
    X, Y = (p[0] * 1920 - x) * s, (p[1] * 1080 - y) * s; an = weich((t - 0.15) / 0.3) * (1 - weich((t - 3.0) / 0.35)); auf = weich((t - 0.45) / 0.2) * (1 - weich((t - 2.85) / 0.2)); return finger(im, X + 26 * (1 - weich((t - 0.1) / 0.5)), Y + 34 * (1 - weich((t - 0.1) / 0.5)), an, auf, (t - 0.55) / 0.55)
def weg(t):
    """a way is drawn to it"""
    j = min(84, max(3, 3 + int(round((t - 0.1) * FPS)))); P = spur('g2'); x, y, b = zug([(0.0, 640, 60, 720), (1.1, 610, 150, 694)], t); im = licht(schnitt(lies('g2', j), x, y, b), 'tag'); p = P[min(84, j)]; s = B / b
    X, Y = (p[0] * 1920 - x) * s, (p[1] * 1080 - y) * s; an = weich((t - 0.1) / 0.3) * (1 - weich((t - 2.75) / 0.35)); auf = weich((t - 0.35) / 0.2) * (1 - weich((t - 2.6) / 0.2)); return finger(im, X, Y, an, auf, (t - 0.45) / 0.55)
def bauen(t):
    """a garden house out of 293 parts, each goes from the pile to its place (hoch.js, scene `h`)"""
    return licht(ganz('h', min(116, max(0, int(round(t * FPS))))), 'tag')
JAHR = [(0.0, 0), (0.4, 1), (0.95, 2), (1.6, 3), (2.05, 4), (2.35, 5), (2.55, 6), (2.75, 7), (2.95, 8), (3.15, 9), (3.35, 10), (3.55, 11)]  # (second, picture: summer, autumn, winter, spring, then the years)
def jahre(t):
    """a year, then nine more"""
    i = max(j for j, q in enumerate(JAHR) if q[0] <= t + 1e-6); d = 0.3 if JAHR[i][1] < 5 else 0.2; k = weich((t - JAHR[i][0]) / d) if i else 1; s = 760 - 14 * t; bild = lambda q: licht(schnitt(lies(f'jahr_{q:02d}', 0), 640 - 2 * t, 30, s), 'winter' if q == 2 else 'tag'); return misch(bild(JAHR[max(0, i - 1)][1]), bild(JAHR[i][1]), k)
TEILE_M1 = [(0, 29), (22, 59), (52, 88), (81, 117)]  # (drawn on four machines, the guests a little different on each: the parts go over into each other)
def freunde(n):
    L = [i for i, (a, e) in enumerate(TEILE_M1) if a <= n <= e]; y = lies(f'm1_{L[0]}', n)
    if len(L) > 1: a, e = TEILE_M1[L[1]][0], TEILE_M1[L[0]][1]; y = misch(y, lies(f'm1_{L[1]}', n), weich((n - a + 0.5) / (e - a + 1)))
    return y
def abend(t):
    """it gets dark, the lanterns glow; friends round the fire"""
    def a(): return licht(schnitt(lies('l1', min(152, 62 + int(t * 45))), 600, 0, 810), 'abend')
    def b(): return licht(schnitt(freunde(min(117, int((t - 1.7) * FPS))), 540, 0, 810), 'abend')
    k = weich((t - 1.75) / 0.4); return a() if k <= 0 else b() if k >= 1 else misch(a(), b(), k)
KAPITEL = [('gaerten', 4.3, 4.1, waechst), ('gehen', 4.0, 1.2, gehen), ('baum', 3.6, 1.6, baum), ('weg', 3.6, 1.9, weg), ('bauen', 4.2, 2.4, bauen), ('jahre', 4.2, 4.0, jahre), ('licht', 4.4, 3.4, abend)]


# ---- pictures in, a film out ----
def ff(*a): subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
def mache(id, sek, f):
    """one chapter, hardly compressed"""
    z = f'{ROH}/{id}.mp4'; p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{B}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '10', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', z + '.teil.mp4'], stdin=subprocess.PIPE)
    for n in range(round(sek * FPS)): p.stdin.write(f(n / FPS).tobytes())
    p.stdin.close(); assert p.wait() == 0; os.replace(z + '.teil.mp4', z); print(f'{id:8s} {sek:.1f} s', flush=True)
# No pictures of the kind B: each of those is softer than the ones it stands between, so in a film this small every leaf is sharp four to eight times a second, and a tree seems to flicker
# (as in the product film on a phone, Falko, 2.1.2027). Measured on the walk, same size: the sharpness of the crowns jumps by 0.10 from picture to picture instead of 0.91
GLEICH = 'bframes=0:ipratio=1.15:qcomp=0.68:aq-mode=3:aq-strength=0.8:ref=6:rc-lookahead=60:deblock=1,0:colorprim=bt709:transfer=bt709:colormatrix=bt709'
def fuege():
    L, t = [], 0.0
    for id, sek, bild, _ in KAPITEL:
        n = int(subprocess.run(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', f'{ROH}/{id}.mp4'], capture_output=True, text=True, check=True).stdout.strip().strip(','))
        if n != round(sek * FPS): print(f'{id}: {n / FPS:.2f} s long, the table says {sek} s: make it anew')
        L.append((id, t, min(bild, n / FPS - 0.1))); t += n / FPS
    with tempfile.TemporaryDirectory() as tmp:
        open(f'{tmp}/l.txt', 'w').write(''.join(f"file '{os.path.abspath(f'{ROH}/{q[0]}.mp4')}'\n" for q in KAPITEL)); ff('-f', 'concat', '-safe', '0', '-i', f'{tmp}/l.txt', '-c', 'copy', f'{tmp}/ganz.mp4')
        rate = int(GROSS * 8 / t); w = ['-i', f'{tmp}/ganz.mp4', '-an', '-vf', 'hqdn3d=1.2:1.0:2.5:2.5', '-c:v', 'libx264', '-preset', 'veryfast' if PROBE else 'slow', '-profile:v', 'high', '-level', '3.1', '-pix_fmt', 'yuv420p', '-b:v', str(rate), '-maxrate', str(int(rate * 2.4)), '-bufsize', str(rate * 4), '-g', '900', '-keyint_min', '30', '-sc_threshold', '0', '-force_key_frames', ','.join(f'{q[1]:.3f}' for q in L), '-x264-params', GLEICH]
        ff(*w, '-pass', '1', '-passlogfile', f'{tmp}/p', '-f', 'mp4', os.devnull); ff(*w, '-pass', '2', '-passlogfile', f'{tmp}/p', '-movflags', '+faststart', f'{tmp}/hoch.mp4')
        os.makedirs(ZIEL + '/hoch', exist_ok=True); [os.remove(f) for f in glob.glob(ZIEL + '/hoch/*.webp')]
        for id, a, s in L: ff('-ss', f'{a + s:.3f}', '-i', f'{tmp}/ganz.mp4', '-frames:v', '1', '-vf', 'scale=540:720:flags=lanczos', '-c:v', 'libwebp', '-quality', '62', f'{ZIEL}/hoch/{id}.webp')
        subprocess.run(['cp', f'{tmp}/hoch.mp4', f'{ZIEL}/hoch.mp4'], check=True)
    p = os.path.join(PLANER, 'schau_kapitel.js'); s = open(p, encoding='utf8').read(); neu = 'export const HOCH = {\n  dauer: %g,\n  L: [\n%s  ],\n};\n' % (round(t, 3), ''.join(f"    ['{k}', {round(a, 3):g}],\n" for k, a, _ in L))
    s = re.sub(r'export const HOCH = \{.*?\n\};\n', lambda m: neu, s, flags=re.S) if 'export const HOCH' in s else s + neu
    open(p, 'w', encoding='utf8').write(s); print(f'{len(L)} chapters, {t:.1f} s, {os.path.getsize(ZIEL + "/hoch.mp4") / 1e6:.2f} MB; pictures: ' + ', '.join(f'{os.path.basename(f)[:-5]} {os.path.getsize(f) // 1000} kB' for f in sorted(glob.glob(ZIEL + '/hoch/*.webp'))))


if __name__ == '__main__':
    if not W: sys.exit(__doc__)
    os.makedirs(ROH, exist_ok=True)
    for id, sek, _, f in KAPITEL:
        if NUR == 'alles' or id in NUR.split(','): mache(id, sek, f)
    if all(os.path.exists(f'{ROH}/{q[0]}.mp4') for q in KAPITEL): fuege()
