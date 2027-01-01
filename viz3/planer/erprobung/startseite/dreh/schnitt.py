"""schnitt.py <second> …: puts single pictures of the minute together, to look at → $ARBEIT/s_##.#.jpg
   schnitt.py film: the whole minute → $ARBEIT/minute.mkv (hardly packed) and out of it the page's three films;  schnitt.py bilder: the page's still pictures
   0 – 10 the open aerial photo · 10 – 20 the garden of today · 20.4, 25.4, 30.4 one proposal after the other · 34 – 43 on foot, the apple tree grows · 43 – 46 the sun sets · 47.4 winter · 49.8 – 60 the plan"""
import json, os, subprocess, sys
from concurrent.futures import ProcessPoolExecutor
from functools import lru_cache
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont
from bahn import cl, so
from drehen import SETZT, VON_BIS, alter
from ort import ARBEIT, FILM, FPS, H, HIER, ROOT, SEKUNDEN, W
from welle import welle
GELB, PAPIER, TINTE = (255, 210, 74), (236, 239, 233), (35, 36, 31)
nummer = lambda t: int(round(t * FPS))


@lru_cache(4)
def orte(n): return json.load(open(FILM + n)) if os.path.exists(FILM + n) else {}


def hol(take, t):
    a, b = (0, 10.76) if take == 'a' else VON_BIS[take]
    return Image.open(f"{FILM}{take}_{min(max(nummer(t), nummer(a)), nummer(b) - 1):04d}.jpg").convert('RGB')


def ton(im, t=0):
    """the 3D pictures a touch clearer, as the photo is; in the evening the shadows a little deeper, so that the lamps glow"""
    a = so(cl((t - 45) / .9)); k = [i / 255 for i in range(256)]
    if a: im = im.point([int(max(0, min(1, x + 1.68 * a * x * (1 - x) * (x - .42))) * 255 + .5) for x in k] * 3)
    return ImageEnhance.Color(ImageEnhance.Contrast(im).enhance(1.05 - .05 * a)).enhance(1.06 + .04 * a)


def klar(take, t): return ton(hol(take, t), 0 if take == 'plan' else t)


def zug(im, Z, stark, breit=6):
    """a closed line through the points (0…1), yellow with a soft dark edge, as the border on the photo"""
    if stark <= 0: return im
    S = 2; lay = Image.new('L', (W * S, H * S), 0); q = [(x * W * S, y * H * S) for x, y in Z]; ImageDraw.Draw(lay).line(q + q[:1], fill=255, width=round(breit * S), joint='curve'); lay = lay.resize((W, H), Image.LANCZOS)
    o = im.copy(); o.paste((20, 20, 12), (0, 0), lay.filter(ImageFilter.GaussianBlur(4)).point(lambda v: int(min(255, v * 1.1) * .55 * stark))); o.paste(GELB, (0, 0), lay.point(lambda v: int(v * stark))); return o


@lru_cache(8)
def schrift(n, dick): return ImageFont.truetype(f'{ROOT}/viz3/planer/schrift/ibm-plex-sans-latin-{dick}-normal.woff2', n)


def schild(im, x, y, a, b, stark):
    """a small paper label with its foot at (x, y); a narrow window of the page cuts off up to a sixth on each side, there it does not go"""
    if stark <= 0: return im
    S = 2; f1, f2 = schrift(25 * S, 600), schrift(25 * S, 400); wa, wb = f1.getlength(a), f2.getlength(b); w, h = wa + wb + 48 * S, 48 * S; X, Y = min(max(x * S - w / 2, 272 * S), (W - 272) * S - w), y * S - h
    l = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0)); d = ImageDraw.Draw(l); d.rounded_rectangle((X, Y, X + w, Y + h), 10 * S, fill=PAPIER + (255,))
    d.text((X + 18 * S, Y + h / 2), a, font=f1, fill=TINTE, anchor='lm'); d.text((X + 30 * S + wa, Y + h / 2), b, font=f2, fill=TINTE, anchor='lm'); l = l.resize((W, H), Image.LANCZOS); A = l.getchannel('A')
    o = im.copy(); o.paste((15, 18, 10), (0, 3), A.filter(ImageFilter.GaussianBlur(7)).point(lambda v: int(v * .42 * stark))); o.paste(l.convert('RGB'), (0, 0), A.point(lambda v: int(v * stark))); return o


def baum(im, t):
    """the click that sets the apple tree, and how old it is"""
    q = orte('baum.json').get(str(nummer(t)))
    if not q: return im
    an, aus = cl((t - SETZT + .55) / .5), 1 - cl((t - SETZT - .5) / .9); g = 1.6 - .6 * so(an) if t < SETZT else 1 + .55 * so(cl((t - SETZT) / .9)); m = q[0]
    im = zug(im, [(m[0] + (x - m[0]) * g, m[1] + (y - m[1]) * g) for x, y in q[2:]], so(an) * aus, 5); j = int(alter(t) + 1e-6)
    return schild(im, m[0] * W, m[1] * H + 74, 'Apfelbaum', 'frisch gesetzt' if j < 1 else 'nach 1 Jahr' if j == 1 else f'nach {j} Jahren', so(cl((t - SETZT + .1) / .3) * (1 - cl((t - 43.2) / .5))))


def szene(t):
    if t < 9.5: return hol('a', t)
    if t < 20.4:
        im = klar('heute', t); R = orte('rand.json').get(str(max(nummer(10), nummer(t)))); im = zug(im, R, 1 - so(cl((t - 12.2) / 1.6))) if R else im
        return Image.blend(hol('a', t), im, so(cl((t - 9.5) / 1.1))) if t < 10.6 else im
    if t < 25.4: return ton(welle(hol('heute', t), hol('eins', t), 'eins', t))
    if t < 30.4: return ton(welle(hol('eins', t), hol('zwei', t), 'zwei', t))
    if t < 34.: return ton(welle(hol('zwei', t), hol('drei', t), 'drei', t))
    if t < 47.4: return baum(klar('drei', t), t)
    if t < 49.8: return Image.blend(klar('drei', t), klar('winter', t), so(cl((t - 47.4) / .8))) if t < 48.2 else klar('winter', t)
    return Image.blend(klar('winter', t), klar('plan', t), so(cl((t - 49.8) / .8))) if t < 50.6 else klar('plan', t)


def bild(t): return szene(t).resize((W, H), Image.BICUBIC, box=(4, 2.25, W - 4, H - 2.25))  # (the outermost points of the 3D pictures are darker: a narrow frame is cut off)


def roh(i): return bild(i / FPS).tobytes()


# ---- the films of the page: name, width, codec and its settings (docs/planer/startseite.md: how much they may weigh)
# (H.264 for everybody. AV1, tried with SVT-AV1 and libaom: at the same weight the paper on the table is cleaner, but the meadow, which is what one looks at, becomes felt; at three quarters of
# the weight every blade of grass is gone)
H264 = ['-c:v', 'libx264', '-preset', 'slower', '-profile:v', 'high', '-level', '4.0', '-refs', '4']
FILME = [('gross', 1280, H264 + ['-crf', '31']), ('klein', 854, H264 + ['-crf', '31'])]
GANZ = 3 * FPS  # (a whole picture every three seconds: the rule on the page jumps there. In the quiet parts of the minute they are half of the weight)
FARBE = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv']


def film():
    m = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264rgb', '-preset', 'ultrafast', '-qp', '8', ARBEIT + '/minute.mkv'], stdin=subprocess.PIPE)
    with ProcessPoolExecutor(max(1, os.cpu_count() - 1)) as ex:
        for i, b in enumerate(ex.map(roh, range(SEKUNDEN * FPS), chunksize=5)): m.stdin.write(b); i % 250 or print(f'{i / FPS:.0f} s', flush=True)
    m.stdin.close(); m.wait()


def packe(*nur):
    for n, b, wie in FILME:
        if nur and n not in nur: continue
        z = f'{HIER}/../film/minute-{n}.mp4'; os.makedirs(os.path.dirname(z), exist_ok=True)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', ARBEIT + '/minute.mkv', '-vf', f'scale={b}:-2:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv420p', *wie, '-g', str(GANZ), *FARBE, '-movflags', '+faststart', '-an', z], check=True)
        print(n, os.path.getsize(z) // 1000, 'kB', flush=True)


# ---- the still pictures of the page: name, second, part of the picture (left, top, right, bottom), size, quality
BILDER = [('abend.webp', 46, (0, 0, W, H), (1600, 900), 76), ('abend-schmal.webp', 46, (430, 0, 1600, 900), (1040, 800), 76), ('mappe.webp', 57.7, (172, 0, 1428, 900), (1200, 860), 80), ('vorschau.jpg', 46, (0, 30, 1600, 870), (1200, 630), 84)]


def bilder():
    for n, t, k, g, q in BILDER:
        bild(t).crop(k).resize(g, Image.LANCZOS).save(f'{HIER}/../bilder/{n}', quality=q, method=6)


if __name__ == '__main__':
    if sys.argv[1] == 'film': film(); packe()
    elif sys.argv[1] == 'packe': packe(*sys.argv[2:])
    elif sys.argv[1] == 'bilder': bilder()
    else:
        for t in map(float, sys.argv[1:]): bild(t).save(f'{ARBEIT}/s_{t:04.1f}.jpg', quality=92)
