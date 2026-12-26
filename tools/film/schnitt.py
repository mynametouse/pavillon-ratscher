#!/usr/bin/env python3
"""The cut of the introduction film (natur-einfuehrung, docs/features/natur-einfuehrung.md): the pictures of viz3/test/film_intro.py → film/garten.mp4.

  python3 tools/film/schnitt.py <pictures: folder with <scene>/<number>.jpg> <sounds: folder> <out: folder> [--bild 540,1230,…] [--ton]
      --bild   only these pictures of the finished film, as <out>/probe_<number>.jpg (to look at it before it is coded)
      --ton    only the sound, as <out>/ton.wav
      --notfall  a missing picture is replaced by its neighbour (to see a film before all of it is drawn)

The clock is that of the music: 25 pictures a second, a bar has 57, the cuts are at 3 + 57 k. The sounds folder is not in the repository: hans.mp3 (the voice, made
with ElevenLabs), musik.mp3 („Windswept“ by Kevin MacLeod, CC BY 4.0), schrift.ttf (Zen Kaku Gothic New Medium, OFL) and
what one hears in the garden: vogel.wav (the planner's own birds: tools/film/voegel.mjs), feuer.wav, bach.wav (tools/film/feuer.py), grillen.mp3 (viz3/extra/*/dist/snd/nacht).
The pictures of „wandel“ bring punkte_*.json with them: where the ground round the fire circle lies in them."""
import glob, json, os, subprocess, sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

B, H, FPS, ENDE = 1280, 720, 25, 2010
# a browser reads a film of this height as BT.709; ffmpeg turns RGB into BT.601 unless told otherwise (reds and greens would be a little off)
FARBE = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv']
# scene: from, to; the pictures reach 8 further on both sides (RAND in film_intro.py)
SZENEN = [('tor', 0, 231), ('oben', 231, 345), ('haus', 345, 459), ('wandelalt', 459, 630), ('planer', 687, 915), ('rosen', 915, 972), ('bach', 972, 1029), ('familie', 1029, 1086),
          ('fruehling', 1086, 1143), ('herbst', 1143, 1200), ('winter', 1200, 1257), ('bau', 1257, 1428), ('brett', 1428, 1542), ('feuer', 1542, 1770), ('nacht', 1770, 2010)]
# how many pictures a dissolve takes (else a cut); at most 16, half of it on each side
WEICH = {231: 16, 345: 6, 459: 10, 687: 14, 915: 12, 972: 12, 1029: 12, 1086: 14, 1143: 16, 1200: 16, 1257: 14, 1428: 8, 1542: 14, 1770: 16}
WELLE = (500, 618)  # the garden of today turns into the other one, outwards from the fire circle
# text, from, to, kind: 'gross' in the middle, 'oben' in the sky, 'klein' at the lower left; a list of (word, from) for a line that comes word by word
TITEL = [('Der Garten bei Ratscher', 26, 200, 'gross'), ('Holzhaus', 347, 373, 'klein'), ('Bungalow', 375, 401, 'klein'), ('Werkstatt', 403, 429, 'klein'), ('Garage', 431, 457, 'klein'),
         ('So könnte er werden', 566, 680, 'klein'), ('Rosenbogen', 921, 968, 'klein'), ('Bachgarten', 978, 1025, 'klein'), ('Familiengarten', 1035, 1082, 'klein'),
         ('Frühling', 1093, 1138, 'klein'), ('Herbst', 1151, 1195, 'klein'), ('Winter', 1208, 1252, 'klein'), ('Eure Werkstatt', 1270, 1360, 'klein'), ('Vom Block zum Brett', 1436, 1534, 'klein'),
         ([('Planen', 1800), ('Bauen', 1828), ('Genießen', 1855)], 1800, 1962, 'oben')]
# the voice: piece of hans.mp3 (from, to) → where it begins in the film (s)
STIMME = [(0.00, 2.05, 3.0), (3.40, 5.05, 10.0), (5.82, 10.15, 13.86), (11.10, 12.85, 19.2), (13.62, 16.70, 28.0), (17.35, 19.75, 32.5), (20.30, 22.62, 37.0), (23.38, 27.30, 43.7),
          (28.02, 30.30, 50.9), (30.78, 33.78, 54.6), (34.38, 37.82, 63.0), (38.42, 39.30, 72.0), (39.72, 40.50, 73.1), (40.76, 41.80, 74.2), (42.30, 43.65, 76.6)]


def weich(k):
    k = min(1.0, max(0.0, k))
    return k * k * (3 - 2 * k)


class Bilder:
    def __init__(self, ordner, notfall=False):
        self.ordner, self.notfall, self.fehlt, self.letztes = ordner, notfall, [], {}

    def __call__(self, szene, n):
        f = os.path.join(self.ordner, szene, f'{n:05d}.jpg')
        im = self.letztes.get(f)
        if im is None:
            im = cv2.imread(f) if os.path.exists(f) else None
            if im is None:
                self.fehlt.append((szene, n))
                if not self.notfall: raise SystemExit(f'missing: {f}')
                da = sorted((abs(int(x[:5]) - n), x) for x in (os.listdir(os.path.join(self.ordner, szene)) if os.path.isdir(os.path.join(self.ordner, szene)) else []) if x[:5].isdigit())
                im = cv2.imread(os.path.join(self.ordner, szene, da[0][1])) if da else np.full((H, B, 3), 40, np.uint8)
            if im.shape[:2] != (H, B): im = cv2.resize(im, (B, H), interpolation=cv2.INTER_AREA)
            if len(self.letztes) > 6: self.letztes.pop(next(iter(self.letztes)))
            self.letztes[f] = im
        return im


def misch(a, b, k):
    return a if k <= 0 else b if k >= 1 else cv2.addWeighted(a, 1 - k, b, k, 0)


def misch_maske(a, b, m):
    """b over a where the mask (uint8) says so."""
    m3 = cv2.merge([m, m, m])
    return cv2.add(cv2.multiply(a, 255 - m3, scale=1 / 255), cv2.multiply(b, m3, scale=1 / 255))


class Welle:
    """How far every point of the picture is from the fire circle, over the ground of the garden (m)."""

    def __init__(self, punkte):
        self.P = {int(k): v for k, v in punkte['bilder'].items()}
        self.G = np.float32(punkte['boden'])  # four places of the ground, metres from the fire circle
        r = 60; self.r, self.s = r, 6  # a map of 120 × 120 m, 6 points a metre
        g = (np.arange(2 * r * self.s, dtype=np.float32) + 0.5) / self.s - r
        X, Y = np.meshgrid(g, g); self.D = np.minimum(np.hypot(X, Y), 250).astype(np.float32)

    def __call__(self, n, R, saum):
        T = cv2.getPerspectiveTransform((self.G + self.r) * self.s, np.float32(self.P[n]))
        d = cv2.warpPerspective(self.D, T, (B // 2, H // 2) if False else (B, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=250)
        k = np.clip((R - d) / saum + 0.5, 0, 1)
        m = (k * k * (3 - 2 * k) * 255).astype(np.uint8)
        rand = np.clip(1 - np.abs(d - R) / (saum * 0.75), 0, 1)
        return m, (rand * 60).astype(np.uint8)


def punkte(bilder):
    P = {'bilder': {}, 'boden': None}
    for f in sorted(glob.glob(os.path.join(bilder, 'wandel', 'punkte_*.json'))): p = json.load(open(f)); P['bilder'].update(p['bilder']); P['boden'] = p['boden']
    return P


class Titel:
    def __init__(self, ton):
        self.f = {'gross': ImageFont.truetype(os.path.join(ton, 'schrift.ttf'), 58), 'klein': ImageFont.truetype(os.path.join(ton, 'schrift.ttf'), 34)}; self.f['oben'] = self.f['gross']
        self.lager = {}

    def bild(self, text, art, dx=0, breite=0):
        key = (text, art, dx, breite)
        if key not in self.lager:
            f = self.f[art]; x0, y0, x1, y1 = f.getbbox(text); w, h = x1 - x0, 90
            x = 60 if art == 'klein' else int((B - (breite or w)) / 2 + dx)
            y = {'gross': int(H * 0.38), 'oben': int(H * 0.13), 'klein': H - 104}[art]
            a = Image.new('L', (B, H), 0); ImageDraw.Draw(a).text((x - x0, y), text, font=f, fill=255); a = np.asarray(a)
            s = cv2.GaussianBlur(a, (0, 0), 6 if art == 'klein' else 11); s = cv2.max(cv2.convertScaleAbs(s, alpha=1.5), cv2.convertScaleAbs(cv2.GaussianBlur(a, (0, 0), 2), alpha=0.8))
            ys, xs = np.where(s > 2); k = (max(0, ys.min()), ys.max() + 1, max(0, xs.min()), xs.max() + 1)
            self.lager[key] = (a[k[0]:k[1], k[2]:k[3]], s[k[0]:k[1], k[2]:k[3]], k)
        return self.lager[key]

    def male(self, im, n):
        for text, ab, bis, art in TITEL:
            if not ab <= n < bis: continue
            aus = weich((bis - n) / 12)
            worte = [(text, ab, 0, 0)]
            if isinstance(text, list):
                luft = 44; W = [self.f[art].getbbox(w)[2] - self.f[art].getbbox(w)[0] for w, _ in text]; ganz = sum(W) + luft * (len(W) - 1); worte = []; dx = 0
                for (w, t), b in zip(text, W): worte.append((w, t, dx, ganz)); dx += b + luft
            for w, t, dx, breite in worte:
                k = min(aus, weich((n - t) / (7 if art == 'klein' else 16)))
                if k <= 0: continue
                a, s, (y0, y1, x0, x1) = self.bild(w, art, dx, breite)
                im = im.copy() if im.flags.owndata is False or im.base is not None else im
                t = im[y0:y1, x0:x1]; t = misch_maske(t, np.full_like(t, 14), cv2.convertScaleAbs(s, alpha=(0.55 if art == 'klein' else 0.7) * k)); im[y0:y1, x0:x1] = misch_maske(t, np.full_like(t, (236, 246, 252)), cv2.convertScaleAbs(a, alpha=k))
        return im


def szene_bild(b, welle, name, n):
    if name != 'wandelalt': return b(name, n)
    # today's garden, the other one coming over it, then the other one alone
    if n >= 620: return b('wandel', n)
    alt = b('wandelalt', n)
    if n < WELLE[0]: return alt
    k = (n - WELLE[0]) / (WELLE[1] - WELLE[0]); R = -3 + 66 * weich(min(1, k)) ** 1.25
    if not welle: return misch(alt, b('wandel', n), weich(k))
    m, rand = welle(n, R, 5.0)
    im = misch_maske(alt, b('wandel', n), m)
    return cv2.add(im, cv2.merge([cv2.convertScaleAbs(rand, alpha=0.55), cv2.convertScaleAbs(rand, alpha=0.85), rand])) if k < 1 else im


def filmbild(b, welle, titel, n):
    L = [(s, a, 687 if s == 'wandelalt' else e) for s, a, e in SZENEN]
    i = next(i for i, (_, a, e) in enumerate(L) if a <= n < e); s, a, e = L[i]
    im = szene_bild(b, welle, s, n)
    if a in WEICH and n < a + WEICH[a] / 2: im = misch(szene_bild(b, welle, L[i - 1][0], n), im, weich((n - a) / WEICH[a] + 0.5 + 0.5 / WEICH[a]))
    elif e in WEICH and n >= e - WEICH[e] / 2: im = misch(im, szene_bild(b, welle, L[i + 1][0], n), weich((n - e) / WEICH[e] + 0.5 + 0.5 / WEICH[e]))
    im = im.copy()
    # it opens out of the dark
    if n < 22: im = cv2.convertScaleAbs(im, alpha=weich((n + 2) / 24))
    return titel.male(im, n)


def ton(quellen, aus):
    """Voice, music (softer while somebody speaks) and what one hears in the garden → a wav."""
    q = lambda f: os.path.join(quellen, f)
    da = [x for x in (('vogel.wav', 0.0, 18.4, 0.42), ('bach.wav', 38.5, 41.7, 0.16), ('feuer.wav', 61.4, 72.6, 0.40), ('grillen.mp3', 62.5, 80.4, 0.30)) if os.path.exists(q(x[0]))]
    E, F = ['-i', q('hans.mp3'), '-i', q('musik.mp3')], []
    for f, *_ in da: E += ['-stream_loop', '-1', '-i', q(f)]
    F.append(f"[0:a]aformat=sample_rates=48000:channel_layouts=mono,highpass=f=70,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=140:makeup=1.6,asplit={len(STIMME)}" + ''.join(f'[v{i}]' for i in range(len(STIMME))))
    for i, (a, b, t) in enumerate(STIMME): F.append(f'[v{i}]atrim={a}:{b},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st={b - a - 0.09:.3f}:d=0.09,adelay={round(t * 1000)}:all=1[w{i}]')
    F.append(''.join(f'[w{i}]' for i in range(len(STIMME))) + f'amix=inputs={len(STIMME)}:normalize=0,apad=whole_dur=80.4,aformat=channel_layouts=stereo,asplit=2[sprache][seite]')
    F.append('[1:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:80.4,afade=t=in:d=0.6,afade=t=out:st=75.6:d=4.6,volume=0.58[m0];[m0][seite]sidechaincompress=threshold=0.025:ratio=3:attack=90:release=800:makeup=1[musik]')
    for i, (f, a, b, laut) in enumerate(da): F.append(f'[{i + 2}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{b - a:.2f},afade=t=in:d=1.4,afade=t=out:st={b - a - 1.8:.2f}:d=1.8,volume={laut},adelay={round(a * 1000)}:all=1[n{i}]')
    F.append('[sprache][musik]' + ''.join(f'[n{i}]' for i in range(len(da))) + f'amix=inputs={2 + len(da)}:normalize=0,atrim=0:80.4,loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[aus]')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *E, '-filter_complex', ';'.join(F), '-map', '[aus]', aus], check=True)


def main():
    arg = [a for a in sys.argv[1:] if not a.startswith('--')]; opt = sys.argv[1:]
    bilder, quellen, aus = arg[:3]; os.makedirs(aus, exist_ok=True)
    if '--ton' in opt: return ton(quellen, os.path.join(aus, 'ton.wav'))
    b = Bilder(bilder, '--notfall' in opt); P = punkte(bilder); welle = Welle(P) if P['bilder'] else None; titel = Titel(quellen)
    if '--bild' in opt:
        for n in map(int, arg[3].split(',')): cv2.imwrite(os.path.join(aus, f'probe_{n:05d}.jpg'), filmbild(b, welle, titel, n), [cv2.IMWRITE_JPEG_QUALITY, 88])
        return print('missing', len(b.fehlt), b.fehlt[:6])
    wav = os.path.join(aus, 'ton.wav'); ton(quellen, wav); roh = os.path.join(aus, 'roh.mkv')
    # once without loss (quickly), then twice for the size
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{B}x{H}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '8', *FARBE, roh], stdin=subprocess.PIPE)
    for n in range(ENDE):
        p.stdin.write(cv2.cvtColor(filmbild(b, welle, titel, n), cv2.COLOR_BGR2RGB).tobytes())
        if n % 250 == 0: print(n, flush=True)
    p.stdin.close(); p.wait()
    rate = os.environ.get('RATE', '2000k'); log = os.path.join(aus, 'pass')
    V = ['-c:v', 'libx264', '-preset', 'slow', '-b:v', rate, '-maxrate', '4500k', '-bufsize', '9000k', '-pix_fmt', 'yuv420p', *FARBE, '-g', '50', '-passlogfile', log]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', roh, *V, '-pass', '1', '-an', '-f', 'null', '/dev/null'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', roh, '-i', wav, *V, '-pass', '2', '-c:a', 'aac', '-b:a', '128k', '-t', f'{ENDE / FPS}', '-movflags', '+faststart', os.path.join(aus, 'garten.mp4')], check=True)
    os.remove(roh)
    print('missing', len(b.fehlt), b.fehlt[:6], os.path.getsize(os.path.join(aus, 'garten.mp4')) // 1000, 'KB')


if __name__ == '__main__': main()
