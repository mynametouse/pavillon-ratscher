"""bild.py: what is done to the pictures of the product film before they are cut: light and colour as of a film, the pointer, words, a garden that unrolls over the lawn.
All pictures are 1920 × 1080 (FILMBREIT=1280: smaller), BGR, 8 bit; 25 a second. docs/planer/produktfilm.md"""
import os, subprocess
import cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont

B = int(os.environ.get('FILMBREIT', 1920)); H, FPS = B * 9 // 16, 25
SCHRIFT = os.environ.get('SCHRIFT', '/home/claude/work/film2/quellen/schrift.ttf')


def weich(k): k = min(1.0, max(0.0, k)); return k * k * (3 - 2 * k)
def aus(k): k = min(1.0, max(0.0, k)); return 1 - (1 - k) ** 3
def groesse(im): return im if im.shape[1] == B and im.shape[0] == H else cv2.resize(im, (B, H), interpolation=cv2.INTER_LANCZOS4 if im.shape[1] < B else cv2.INTER_AREA)
def lies(f): im = cv2.imread(f); assert im is not None, f; return im


# ---- light and colour ----
_x = np.arange(256, dtype=np.float32) / 255
def _kurve(g, s):
    """gamma and a soft S; as a table"""
    y = _x ** g; y = y + s * (y - 0.5) * (1 - np.abs(2 * y - 1)) * 1.0; return np.clip(y, 0, 1)
LOOK = {  # gamma, contrast, saturation, warm lights, bloom (how much, from where), edges darker
    'tag': (0.80, 0.30, 1.10, 0.020, 0.10, 0.80, 0.14), 'gold': (0.98, 0.30, 1.12, 0.035, 0.22, 0.72, 0.22), 'regen': (0.66, 0.30, 1.05, 0.0, 0.10, 0.80, 0.18), 'winter': (0.80, 0.30, 1.05, 0.0, 0.10, 0.80, 0.20),
    'daemmer': (1.02, 0.26, 1.20, 0.05, 0.42, 0.60, 0.24), 'nacht': (1.12, 0.24, 1.24, 0.06, 0.50, 0.55, 0.28), 'papier': (1, 0, 1, 0, 0, 1, 0.0)}
yy, xx = np.mgrid[0:H, 0:B].astype(np.float32); RAND = np.clip(((xx - B / 2) / (B * 0.62)) ** 2 + ((yy - H / 2) / (H * 0.66)) ** 2, 0, 1.4)[..., None]


def look(im, name, k=1.0):
    if isinstance(name, tuple): a, b, m = name; return cv2.addWeighted(look(im, a), 1 - m, look(im, b), m, 0)
    g, s, sat, warm, blo, thr, vig = LOOK[name]; y = cv2.LUT(im, (_kurve(g, s) * 255 + 0.5).astype(np.uint8)).astype(np.float32)
    if sat != 1: l = y @ np.float32([0.114, 0.587, 0.299]); y = l[..., None] + (y - l[..., None]) * sat
    if warm: w = np.clip((y.max(2, keepdims=True) - 110) / 145, 0, 1) * warm; y = y * (1 + w * np.float32([-1.0, 0.12, 0.9]))
    if blo:
        q = cv2.resize(np.clip(y, 0, 255), (B // 4, H // 4), interpolation=cv2.INTER_AREA); h = np.clip((q.max(2, keepdims=True) - thr * 255) / ((1 - thr) * 255), 0, 1) * q; h = cv2.GaussianBlur(h, (0, 0), 9) * 0.6 + cv2.GaussianBlur(h, (0, 0), 26) * 0.4
        h = cv2.resize(h, (B, H), interpolation=cv2.INTER_LINEAR) * blo; y = 255 - (255 - np.clip(y, 0, 255)) * (255 - np.clip(h, 0, 255)) / 255
    if vig: y = y * (1 - vig * RAND)
    return np.clip(y, 0, 255).astype(np.uint8)


def naeher(im, s, cx=0.5, cy=0.5, dx=0.0, dy=0.0):
    """a slow push on a still: s times as large about (cx, cy)"""
    h, w = im.shape[:2]; f = B / w * s; M = np.float32([[f, 0, B * cx - f * w * cx - dx * B], [0, f, H * cy - f * h * cy - dy * H]])
    return cv2.warpAffine(im, M, (B, H), flags=cv2.INTER_AREA if f < 0.7 else cv2.INTER_LANCZOS4 if f > 1 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def welle(vorher, nachher, fern, k, breit=0.10, glanz=0.55):
    """k 0 … 1: `nachher` spreads over `vorher` from the point the distances `fern` (0 … 1) are measured from, a soft light on its rim"""
    r = -breit + (1 + 2 * breit) * k; a = np.clip((r - fern) / breit, 0, 1); a = a * a * (3 - 2 * a); a = a[..., None]
    y = vorher.astype(np.float32) * (1 - a) + nachher.astype(np.float32) * a
    if glanz: s = np.exp(-((fern - r) / (breit * 0.55)) ** 2)[..., None] * glanz * min(1, 5 * k, 5 * (1 - k)); y = y + s * np.float32([205, 232, 255]) * (0.42 + y / 520)
    return np.clip(y, 0, 255).astype(np.uint8)


# ---- what is laid over it ----
_f = {}
def schrift(gr): return _f.setdefault(gr, ImageFont.truetype(SCHRIFT, gr))
def lege(im, rgba, x, y, k=1.0):
    """an RGBA picture (as numpy, RGBA order) over im"""
    if k <= 0: return im
    h, w = rgba.shape[:2]; x, y = int(round(x)), int(round(y)); x0, y0, x1, y1 = max(0, x), max(0, y), min(im.shape[1], x + w), min(im.shape[0], y + h)
    if x1 <= x0 or y1 <= y0: return im
    q = rgba[y0 - y:y1 - y, x0 - x:x1 - x]; a = q[..., 3:4].astype(np.float32) / 255 * k; t = im[y0:y1, x0:x1].astype(np.float32); im[y0:y1, x0:x1] = np.clip(t * (1 - a) + q[..., 2::-1].astype(np.float32) * a, 0, 255).astype(np.uint8); return im


def worte(text, gr, farbe=(255, 255, 255), schatten=0.6, abstand=0):
    k = ('w', text, gr, farbe, schatten, abstand)
    if k not in _f:
        f = schrift(gr); w = int(sum(f.getlength(c) + abstand for c in text)) if abstand else int(f.getlength(text)); a = Image.new('RGBA', (w + 80, int(gr * 1.6) + 60), (0, 0, 0, 0)); D = ImageDraw.Draw(a)
        def schreib(D, fa):
            if not abstand: D.text((40, 30), text, font=f, fill=fa); return
            x = 40
            for c in text: D.text((x, 30), c, font=f, fill=fa); x += f.getlength(c) + abstand
        if schatten:
            s = Image.new('L', a.size, 0); schreib(ImageDraw.Draw(s), 255); s = np.asarray(s).astype(np.float32); s = np.clip(cv2.GaussianBlur(s, (0, 0), gr * 0.16) * 1.6, 0, 255) * schatten; q = np.zeros((*s.shape, 4), np.uint8); q[..., :3] = (18, 24, 14); q[..., 3] = s.astype(np.uint8); a = Image.fromarray(q); D = ImageDraw.Draw(a)
        t = Image.new('RGBA', a.size, (*farbe, 0)); schreib(ImageDraw.Draw(t), (*farbe, 255)); _f[k] = np.asarray(Image.alpha_composite(a, t))
    return _f[k]


def _zeiger():
    g = Image.new('RGBA', (340, 340), 0); D = ImageDraw.Draw(g); P = [(60, 40), (60, 262), (114, 212), (152, 296), (192, 278), (155, 198), (228, 192)]
    s = Image.new('L', g.size, 0); ImageDraw.Draw(s).polygon([(x + 8, y + 14) for x, y in P], fill=150); s = cv2.GaussianBlur(np.asarray(s), (0, 0), 9); q = np.zeros((340, 340, 4), np.uint8); q[..., 3] = s; g = Image.fromarray(q); D = ImageDraw.Draw(g)
    D.polygon(P, fill=(22, 24, 20, 255)); D.line(P + [P[0], P[1]], fill=(255, 255, 255, 255), width=15, joint='curve'); return np.asarray(g.resize((68, 68), Image.LANCZOS))
ZEIGER = _zeiger()
def maus(im, x, y, druck=None, k=1.0):
    """the pointer with its tip at (x, y); druck 0 … 1: the ring of a click"""
    if druck is not None and 0 <= druck < 1: l = im.copy(); cv2.circle(l, (int(x * 8), int(y * 8)), int((10 + 44 * aus(druck)) * 8), (255, 255, 255), 4, cv2.LINE_AA, 3); cv2.addWeighted(l, 0.8 * (1 - druck) * k, im, 1 - 0.8 * (1 - druck) * k, 0, im)
    return lege(im, ZEIGER, x - 12, y - 8, k)
def weg(P, t):
    """the pointer's way: [(time, x, y)], softly, on a slight arc"""
    if t <= P[0][0]: return P[0][1:]
    for a, b in zip(P, P[1:]):
        if t < b[0]: k = weich((t - a[0]) / (b[0] - a[0])); dx, dy = b[1] - a[1], b[2] - a[2]; o = 0.06 * np.sin(np.pi * k); return a[1] + dx * k - dy * o, a[2] + dy * k + dx * o
    return P[-1][1:]


class Datei:
    """one scene, one file: pictures go in, an mp4 comes out; the name is its own only when it is whole"""
    def __init__(s, ziel, crf=15): s.ziel, s.tmp = ziel, ziel[:-4] + '.teil.mp4'; s.p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{B}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', str(crf), '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', s.tmp], stdin=subprocess.PIPE); s.n = 0
    def bild(s, im): s.p.stdin.write(im.tobytes()); s.n += 1
    def zu(s): s.p.stdin.close(); assert s.p.wait() == 0; os.replace(s.tmp, s.ziel); return s.n
