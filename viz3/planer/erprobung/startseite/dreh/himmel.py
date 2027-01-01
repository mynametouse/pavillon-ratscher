"""himmel.py: the first ten seconds: down over the open aerial photo to the plot, its border draws itself → $ARBEIT/film/a_####.jpg (with seconds behind it: only those)"""
import math, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
from bahn import SX, cl, sm
from ort import ARBEIT, FILM, FPS, GRENZE, H, W
Image.MAX_IMAGE_PIXELS = None
klar = lambda n: ImageEnhance.Color(ImageEnhance.Contrast(Image.open(f'{ARBEIT}/luft/{n}.png').convert('RGB')).enhance(1.10)).enhance(1.12)
B0, B1 = 776., 160.  # how many metres the picture is wide, first and last (the wide photo shows 1000 m, and the plot sits to the right of the middle); 160 m: just what the 3D garden takes over
WEIT, NAH = None, None
breite = lambda t: B0 * (B1 / B0) ** sm(cl((t - .5) / 6.3))  # (evenly on the scale of the eye)


def aus(q, meter, b):
    k = q.width / meter; bw, bh = b * k, b * k * H / W; x, y = q.width / 2, q.height / 2
    return q.resize((W, H), Image.LANCZOS if bw > W else Image.BICUBIC, box=(x - bw * (.5 + SX), y - bh / 2, x + bw * (.5 - SX), y + bh / 2))


def blick(b):
    global WEIT, NAH
    WEIT, NAH = WEIT or klar('weit'), NAH or klar('mittel')
    if b > 312: return aus(WEIT, 1000., b)
    im = aus(NAH, 400., b); im = Image.blend(im, aus(WEIT, 1000., b), (b - 262) / 50) if b > 262 else im  # (the finer photo comes in softly)
    return im.filter(ImageFilter.UnsharpMask(2.2, 70, 2))


R = [tuple(p) for p in GRENZE] + [tuple(GRENZE[0])]; L = [0.]
for a, c in zip(R, R[1:]): L.append(L[-1] + math.dist(a, c))


def linie(im, b, wie):
    """the first part (0…1) of the border on the picture"""
    if wie <= 0: return im
    S = 2; k = W * S / b; px = lambda p: (W * S * (.5 + SX) + p[0] * k, H * S / 2 - p[1] * k); Z = [px(R[0])]; s = wie * L[-1]
    for i in range(1, len(R)):
        if L[i] <= s: Z.append(px(R[i])); continue
        f = (s - L[i - 1]) / (L[i] - L[i - 1]); a, c = R[i - 1], R[i]; Z.append(px((a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f))); break
    lay = Image.new('L', (W * S, H * S), 0); d = ImageDraw.Draw(lay); d.line(Z, fill=255, width=6 * S, joint='curve')
    for q in Z: d.ellipse((q[0] - 3 * S, q[1] - 3 * S, q[0] + 3 * S, q[1] + 3 * S), fill=255)
    lay = lay.resize((W, H), Image.LANCZOS); o = im.copy()
    o.paste((20, 20, 12), (0, 0), lay.filter(ImageFilter.GaussianBlur(4)).point(lambda v: int(min(255, int(v * 1.1)) * .55))); o.paste((255, 210, 74), (0, 0), lay); return o


def bild(i): t = i / FPS; b = breite(t); linie(blick(b), b, sm(cl((t - 6.2) / 2.2))).save(f'{FILM}a_{i:04d}.jpg', quality=95)


if __name__ == '__main__':
    N = [round(float(t) * FPS) for t in sys.argv[1:]] or range(270)
    with ProcessPoolExecutor(2) as ex: list(ex.map(bild, N))
