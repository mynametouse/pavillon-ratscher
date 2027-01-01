"""pflock.py: the short film „Wozu Pflöcke?“ (docs/planer/produktfilm.md), cut from the pictures of tools/film/szenen/pflock.js: what lies on the lawn in numbers and words, voice, sounds, music, subtitles.
  python3 pflock.py <work folder> [bild|ton|fertig …]      (without: all three)      <work folder>/bilder/<scene>/<n>.jpg (+ .json), bilder/<scene>_m/<n>.png, ton/stimme_roh.mp3, musik/felicity.mp3
  → <work folder>/film/: bild.mp4, ton.wav, then pflock.mp4 (1280), pflock-klein.mp4 (960), pflock.webp, pflock.de.vtt, pflock.en.vtt. They belong into viz3/planer/schau/pflock/, a folder of
  their own: a .webp beside the others there would be taken for a chapter of the loading screen (viz3/planer/bauen3d.py)."""
import glob, json, os, subprocess, sys
os.environ.setdefault('FILMBREIT', '1280')
W = sys.argv[1]; WAS = sys.argv[2:] or ['bild', 'ton', 'fertig']; Z = W + '/film'; D = W + '/bilder/'; os.makedirs(Z, exist_ok=True); os.environ['FILMWERK'] = W; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cv2, numpy as np
import bild
from bild import B, H, FPS, Datei, lege, lies, look, schrift, weich, welle, worte
from PIL import Image, ImageDraw

# ---- the cut: scene, its first second, how long. The music has a beat every 0.75 s, every cut but one lies on it ----
SCHNITT = [('p1', 0.3, 2.25), ('p2', 0.0, 3.75), ('p3', 0.25, 3.75), ('p4', 0.0, 2.25), ('p5', 0.0, 4.5), ('p6', 0.0, 3.0), ('p7', 0.1, 2.25), ('p7b', 0.1, 1.5), ('p8', 0.0, 5.25)]
AB = {}; t = 0
for s, von, lang in SCHNITT: AB[s] = (t, von, lang); t += lang
DAUER = t; LICHT = 'tag'; WAECHST = AB['p8'][0] + 0.75  # (the garden begins to grow)
T = lambda s, u: AB[s][0] + u - AB[s][1]  # (a second of a scene as a second of the film)
# what is said: second of the film, the part of the recording, the sentence (None: it goes on with the one before)
STIMME = [(0.35, 'wozu', 'Wozu eigentlich Pflöcke?'), (2.45, 'papier', 'Auf dem Papier passt alles.'), (4.3, 'draussen', 'Aber passt es auch draußen?'), (6.25, 'zwei', 'Zwei Maßbänder, zwei Hausecken.'), (8.6, 'treffen', 'Wo sie sich treffen: ein Pflock.'), (9.87, 'pflock', None), (12.25, 'schnur', 'Dann spannst du die Schnur.'), (14.1, 'gross', 'So groß wird es wirklich.'),
    (16.75, 'weg', 'Der Weg? Zu schmal für zwei.'), (17.6, 'schmal', None), (20.0, 'versetz', 'Pflock versetzen, und es passt.'), (23.1, 'passt', None), (25.1, 'erst', 'Erst abstecken. Dann graben.'), (26.4, 'dann', None)]
SAGT = dict(wozu=(0.0, 1.72), papier=(2.47, 4.1), draussen=(4.37, 6.15), zwei=(6.72, 9.0), treffen=(9.26, 10.24), pflock=(10.48, 11.1), schnur=(11.61, 12.98), gross=(13.21, 14.9), weg=(15.35, 15.92), schmal=(16.24, 17.34), versetz=(17.65, 18.6), passt=(18.71, 19.48), erst=(19.91, 20.96), dann=(21.22, 22.2))
ENGLISCH = ['What are the pegs for?', 'On paper, everything fits.', 'But does it fit out here?', 'Two tapes, two corners of the house.', 'Where they meet: a peg.', 'Then you run the string.', 'This is how big it really gets.', 'The path? Too narrow for two.', 'Move a peg, and it fits.', 'First mark it out. Then dig.']


# ---------------- the picture ----------------
def zahl(v): return f'{round(v * 100)} cm' if v < 0.995 else f'{v:.2f}'.replace('.', ',') + ' m'
def schild(im, x, y, text, k=1.0, farbe=(244, 197, 24), tinte=(22, 20, 14), gr=34, breit=None):
    """a small label whose middle is at (x, y)"""
    if k <= 0: return im
    q = ('s', text, farbe, gr, breit)
    if q not in bild._f:
        f = schrift(gr * 2); w = max(breit * 2 if breit else 0, int(f.getlength(text)) + gr * 2); h = int(gr * 3.1); a = Image.new('RGBA', (w + 40, h + 40), (0, 0, 0, 0)); s = Image.new('L', a.size, 0); ImageDraw.Draw(s).rounded_rectangle((20, 26, 20 + w, 26 + h), h // 2, fill=120); v = np.zeros((a.size[1], a.size[0], 4), np.uint8); v[..., 3] = cv2.GaussianBlur(np.asarray(s), (0, 0), 7)
        a = Image.fromarray(v); d = ImageDraw.Draw(a); d.rounded_rectangle((20, 20, 20 + w, 20 + h), h // 2, fill=(*farbe, 255)); d.text((20 + w / 2, 20 + h / 2), text, font=f, fill=(*tinte, 255), anchor='mm'); bild._f[q] = np.asarray(a.resize((a.size[0] // 2, a.size[1] // 2), Image.LANCZOS))
    p = bild._f[q]; return lege(im, p, x - p.shape[1] / 2, y - p.shape[0] / 2, k)
def scheibe(im, x, y, b, k):
    """the name of a corner of the house: a disc above it, a line down to the place"""
    if k <= 0: return im
    l = im.copy(); p = lambda u, v: (int(round(u * 16)), int(round(v * 16))); cv2.line(l, p(x, y), p(x, y - 34), (31, 36, 35), 3, cv2.LINE_AA, 4); cv2.circle(l, p(x, y), 5 * 16, (31, 36, 35), -1, cv2.LINE_AA, 4); cv2.circle(l, p(x, y - 46), 20 * 16, (255, 255, 255), -1, cv2.LINE_AA, 4); cv2.circle(l, p(x, y - 46), int(17.5 * 16), (31, 36, 35), -1, cv2.LINE_AA, 4)
    q = Image.fromarray(l[..., ::-1]); ImageDraw.Draw(q).text((x, y - 46), b, font=schrift(23), fill=(255, 255, 255), anchor='mm'); return cv2.addWeighted(np.asarray(q)[..., ::-1].copy(), k, im, 1 - k, 0)
def strecke(im, a, b, text, k=1.0, gut=False):
    """a measure between two places on the ground: a line with its ends, its length below it"""
    if k <= 0: return im
    l = im.copy(); a, b = (np.float32([p[0] * B, p[1] * H]) for p in (a, b)); d = b - a; n = d / (np.linalg.norm(d) + 1e-6); q = np.float32([-n[1], n[0]]); P = lambda p: tuple(int(round(v * 16)) for v in p)
    for farbe, dick in (((20, 26, 16), 7), ((255, 255, 255), 3)):
        for u, v in ((a, b), (a - q * 11, a + q * 11), (b - q * 11, b + q * 11)): cv2.line(l, P(u), P(v), farbe, dick, cv2.LINE_AA, 4)
    im = cv2.addWeighted(l, k, im, 1 - k, 0); m = (a + b) / 2; return schild(im, m[0], m[1] + 36, text, k, (255, 255, 255) if not gut else (205, 235, 170), (28, 32, 22), 30)
_w = {}
def feldwort(text, w, d, breit):
    """a word as large as it lies on the lawn: w × d metres of a field, 100 px a metre, the letters drawn long, since one sees them lying"""
    if (text, w) not in _w:
        s = 200; a = Image.new('L', (int(w * s), int(d * s)), 0); f = schrift(300); l = f.getlength(text); g = f.size * breit * s / l; f = schrift(int(g)); t_ = Image.new('L', (int(breit * s) + 80, int(g * 1.5)), 0); ImageDraw.Draw(t_).text((t_.size[0] / 2, t_.size[1] / 2), text, font=f, fill=255, anchor='mm'); t_ = t_.resize((t_.size[0], int(t_.size[1] * 1.75)), Image.LANCZOS); a.paste(t_, ((a.size[0] - t_.size[0]) // 2, (a.size[1] - t_.size[1]) // 2)); _w[(text, w)] = np.asarray(a)
    return _w[(text, w)]
_r = np.random.default_rng(5); KREIDE = np.clip(0.9 + 0.12 * cv2.GaussianBlur(_r.normal(size=(H, B)).astype(np.float32), (0, 0), 1.1) * 3, 0.62, 1)[..., None]
def auf_rasen(im, ecken, text, w, d, breit, k):
    """the word lies in the field whose corners are seen at `ecken`"""
    if k <= 0: return im
    a = feldwort(text, w, d, breit); h_, w_ = a.shape; M = cv2.getPerspectiveTransform(np.float32([[0, 0], [w_, 0], [w_, h_], [0, h_]]), np.float32([[p[0] * B, p[1] * H] for p in ecken])); m = cv2.warpPerspective(a, M, (B, H), flags=cv2.INTER_AREA)[..., None].astype(np.float32) / 255 * KREIDE * 0.93 * k
    return np.clip(im * (1 - m) + np.float32([236, 250, 248]) * m, 0, 255).astype(np.uint8)


def roh(s, n): L = _da(s); return lies(f'{D}{s}/{min(L, key=lambda m: abs(m - n)):04d}.jpg')
_l = {}
def _da(s):
    if s not in _l: _l[s] = sorted(int(os.path.basename(f)[:-4]) for f in glob.glob(f'{D}{s}/*.jpg')); assert _l[s], 'no pictures of ' + s
    return _l[s]
def marken(s, n): f = f'{D}{s}/{min(_da(s), key=lambda m: abs(m - n)):04d}.json'; return json.load(open(f)) if os.path.exists(f) else None
def groesse(im): return im if im.shape[1] == B else cv2.resize(im, (B, H), interpolation=cv2.INTER_AREA if im.shape[1] > B else cv2.INTER_LANCZOS4)
RAU = sum(q * (lambda v: v / v.std())(cv2.resize(cv2.GaussianBlur(_r.normal(size=(H // 2, B // 2)).astype(np.float32), (0, 0), g), (B, H), interpolation=cv2.INTER_CUBIC)) for g, q in ((1.6, 0.5), (8, 0.8), (28, 0.6)))
def fern(s, n, weit):
    m = cv2.imread(f'{D}{s}_m/{min(_da(s), key=lambda q: abs(q - n)):04d}.png', cv2.IMREAD_UNCHANGED); m = cv2.resize((m[..., 0] if m.ndim > 2 else m).astype(np.float32) / 255 * 60, (B, H), interpolation=cv2.INTER_AREA); m = np.minimum(cv2.GaussianBlur(m, (0, 0), 3), weit * 1.3); return np.clip((m + RAU * np.clip(m / 12, 0.08, 0.38)) / weit, 0, 1)
NACHHER = 'p8c' if glob.glob(D + 'p8c/*.jpg') and os.environ.get('GOLD') else 'p8b'


def bild_(s, u, t):
    """scene s at its second u, second t of the film"""
    n = int(round(u * FPS)); rein = lambda a, b: weich((u - a) / (b - a))
    if s == 'p8':
        k = weich((t - WAECHST) / 2.5) * 0.35 + np.clip((t - WAECHST) / 2.5, 0, 1) * 0.65; a = look(groesse(roh('p8a', n)), LICHT) if k < 1 else None; m = marken('p8a', n)
        if a is not None and m: a = strecke(a, m['a'], m['b'], zahl(m['m']), (1 - rein(0.7, 1.0)) * rein(0.02, 0.2), True)
        im = a if k <= 0 else look(groesse(roh(NACHHER, n)), 'gold' if NACHHER == 'p8c' else LICHT); im = welle(a, im, fern(NACHHER, n, 15.5), k, 0.10, 0.16) if 0 < k < 1 else im
        q = weich((t - DAUER + 2.1) / 0.5)
        if q: w = worte('Stimme: elevenlabs.io     Musik: „Felicity“ von Scott Buckley, CC BY 4.0', 23, (255, 255, 255), 0.9); im = lege(im, w, (B - w.shape[1]) / 2, H - 78, q * 0.96)
        return im
    im = look(groesse(roh(s, n)), LICHT); m = marken(s, n)
    if s in ('p3', 'p4') and m:
        k = rein(0.55, 0.9) if s == 'p3' else 1.0
        for e in 'ab': im = schild(im, m[e][0] * B, m[e][1] * H, zahl(m[e][2]), k, breit=150)
        for e in 'AB':  # (the two corners have their names, as on the sheet)
            if e in m: im = scheibe(im, m[e][0] * B, m[e][1] * H, e, rein(0.3, 0.6))
    if s == 'p5' and m:
        k = rein(2.75, 3.25); im = auf_rasen(im, m['links'], 'Beet', 3.6, 6.5, 2.3, k); im = auf_rasen(im, m['rechts'], 'Beet', 3.6, 6.5, 2.3, k); im = auf_rasen(im, m['platz'], 'Terrasse', 4.8, 4.0, 3.5, rein(2.95, 3.45))
    if s == 'p6' and m: im = strecke(im, m['a'], m['b'], zahl(m['m']), rein(1.0, 1.35))
    if s == 'p7' and m: im = strecke(im, m['b'], m['a'], zahl(m['m']), 1.0, m['m'] > 1.15)
    return im


def schneide(nur=None):
    L = []
    for i, (s, von, lang) in enumerate(SCHNITT):
        f = f'{Z}/{i:02d}_{s}.mp4'; L.append(f)
        if nur and s not in nur and os.path.exists(f): continue
        d = Datei(f, 15); a = round(AB[s][0] * FPS); b = round((AB[s][0] + lang) * FPS)
        for j in range(a, b): d.bild(bild_(s, von + (j - a) / FPS, j / FPS))
        d.zu(); print('  ', s, b - a, 'pictures', flush=True)
    open(Z + '/liste.txt', 'w').write('\n'.join(f"file '{f}'" for f in L)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', Z + '/liste.txt', '-c', 'copy', Z + '/bild.mp4'], check=True)


# ---------------- the sound ----------------
def ton_():
    import ton
    from ton import band, raum, stereo, zeit, rng
    R = ton.R; ton.SAGT = SAGT; f = lambda n: ton.SND + '/' + n + '.mp3'
    def schlegel(o):  # a wooden mallet on a wooden peg in the ground: what was recorded at a wedge, and the body below it
        t = zeit(0.4); g = rng.uniform(0.96, 1.05); x = np.sin(2 * np.pi * 196 * g * t) * np.exp(-t * 30) * 0.95 + np.sin(2 * np.pi * 421 * g * t) * np.exp(-t * 44) * 0.5 + np.sin(2 * np.pi * 905 * g * t) * np.exp(-t * 85) * 0.22 + np.sin(2 * np.pi * np.cumsum(58 + 70 * np.exp(-t * 34)) / R) * np.exp(-t * 17) * 0.7; y = stereo(x, o.get('p', 0)); h = ton.holen(f(f'wedge_hit_0{o.get("n", 1)}'))[:len(y)].astype(np.float64); y[:len(h)] += ton.tief(h, 5200) * 1.5; return raum(y, 0.7, 0.16)
    def zug(o):  # a tape that is pulled out of its reel
        s = o.get('s', 3.0); t = zeit(s); x = band(rng.normal(size=len(t)), 1900, 7200) * (0.35 + 0.65 * np.clip(np.sin(2 * np.pi * 31 * t + 2.2 * np.sin(2 * np.pi * 1.8 * t)), 0, 1) ** 2) * (0.7 + 0.3 * np.sin(2 * np.pi * 1.8 * t)); return stereo(x * 0.5, o.get('p', 0))
    ton.MACHT.update(schlegel=schlegel, zug=zug)
    bett = lambda t, bis, name, d, **o: (t, 'datei', d, dict(f=f(name), s=bis - t, bett=1, ein=o.pop('ein', 0.6), aus=o.pop('aus', 0.8), **o)); laut = lambda t, name, d, **o: (t, 'datei', d, dict(f=f(name), **o))
    schritte = lambda a, b, d, p=0.0, je=0.55, k=0: [laut(a + i * je, f'step_grass_{(i * 3 + k) % 8 + 1:02d}', d, p=p + (0.12 if i % 2 else -0.12)) for i in range(int((b - a) / je) + 1)]
    S = json.load(open(W + '/schlag.json')) if os.path.exists(W + '/schlag.json') else dict(p4=[0.75, 1.35, 1.95], p7b=[0.45, 1.05])
    TOENE = [bett(0, DAUER, 'amb_birds_day', -13, ein=0.25, aus=1.6), laut(0.9, 'bird_blackbird_02', -21, p=0.5), laut(5.0, 'bird_greattit_02', -20, p=-0.5), laut(15.6, 'bird_chaffinch_01', -20, p=0.5), laut(26.2, 'bird_blackbird_01', -19, p=-0.4)]
    TOENE += [(0.15, 'papier', -23, dict(s=0.4)), (2.3, 'papier', -20, dict(s=0.35)), (T('p2', 2.15), 'papier', -19, dict(s=0.5)), (T('p2', 1.95), 'wusch', -27, dict(s=1.3, a=260, b=1500, spitze=0.5))]
    TOENE += [(T('p3', 0.25), 'zug', -25, dict(s=2.6, p=-0.3, ein=0.05, aus=0.3))] + schritte(T('p3', 0.3), T('p3', 2.7), -17)
    TOENE += [(T('p4', u), 'schlegel', -5.5 - 0.5 * (i == 0), dict(n=i % 3 + 1, p=0.05)) for i, u in enumerate(S['p4'])]
    TOENE += schritte(T('p5', 0.1), T('p5', 2.5), -19, je=0.53, k=2) + [(T('p5', 0.2), 'wusch', -25, dict(s=3.2, a=200, b=1900, spitze=0.72)), (T('p5', 2.75), 'glocke', -23, dict(n=[73, 80, 85], d=0.1))]
    TOENE += schritte(T('p6', 0.1), T('p6', 2.0), -17, 0.1, 0.56, 1) + schritte(T('p6', 0.32), T('p6', 2.0), -18, -0.3, 0.58, 4) + [(T('p6', 1.05), 'plopp', -22, dict(p=-0.1))]
    TOENE += [(T('p7', 0.32), 'plopp', -15, dict(p=0.1)), (T('p7', 0.5), 'papier', -24, dict(s=0.7)), (T('p7', 1.42), 'plumps', -19)] + [(T('p7b', u), 'schlegel', -5.5, dict(n=i % 3 + 1)) for i, u in enumerate(S['p7b'])] + [(T('p7', 1.55), 'glocke', -24, dict(n=[85]))]
    TOENE += schritte(T('p8', 0.1), T('p8', 5.0), -24, 0.1, 0.56, 1) + [(WAECHST - 0.4, 'schwung', -13, dict(s=1.5)), (WAECHST - 0.05, 'wusch', -15, dict(s=3.0, a=170, b=3200, spitze=0.42)), (WAECHST, 'glocke', -18, dict(n=[73, 80, 85, 89, 92], d=0.11))] + [(WAECHST + 0.2 + 0.17 * i, 'plopp', -30, dict(p=((i * 37) % 11 - 5) / 7)) for i in range(11)]
    # (from its bar at 12.0 s: the next part, at 36.0, begins when the garden begins to grow)
    MUSIK = [(0, 12.0, 12.0 + DAUER, -3.0, 0.25, 0.0)]; KURVE = [(0, -6), (10, -5), (AB['p5'][0] + 2, -3.5), (WAECHST - 0.3, -2), (WAECHST, 2.5), (DAUER - 1.9, 2.5), (DAUER, -18)]
    ton.mische(dict(stimme=[(a, w) for a, w, _ in STIMME], musik=MUSIK, kurve=KURVE, toene=TOENE), DAUER, Z + '/ton.wav', spuren=Z + '/spur')


def texte():
    L = []
    for t_, w, s in STIMME:
        e = t_ + SAGT[w][1] - SAGT[w][0]
        if s: L.append([t_, e, s])
        else: L[-1][1] = e
    for i, q in enumerate(L): q[1] = min(max(q[1] + 0.45, q[0] + 1.2), L[i + 1][0] - 0.04 if i + 1 < len(L) else DAUER)
    assert len(L) == len(ENGLISCH); z = lambda t_: f'{int(t_ // 3600):02d}:{int(t_ // 60) % 60:02d}:{int(t_ % 60):02d}.{int(round(t_ * 1000)) % 1000:03d}'
    for d, S in (('de', [q[2] for q in L]), ('en', ENGLISCH)): open(f'{Z}/pflock.{d}.vtt', 'w', encoding='utf-8').write('WEBVTT\n\n' + '\n'.join(f'{z(a)} --> {z(b)}\n{s}\n' for (a, b, _), s in zip(L, S)))


def fertig():
    texte(); farbe = ['-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709']
    for name, b, mb, audio in (('pflock', 1280, 7.4, 128), ('pflock-klein', 960, 3.7, 96)):  # (two passes: as good as it goes below the size that fits)
        k = int(mb * 8e6 / DAUER / 1000 - audio); g = ['-i', Z + '/bild.mp4', '-i', Z + '/ton.wav']; v = ['-map', '0:v', '-vf', f'hqdn3d=1.2:1.2:4:4,scale={b}:-2:flags=lanczos', '-c:v', 'libx264', '-preset', 'medium', '-b:v', f'{k}k', '-maxrate', f'{int(k * 1.9)}k', '-bufsize', f'{k * 3}k', '-profile:v', 'high', '-level', '4.0', '-g', '50', *farbe]
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *g, *v, '-pass', '1', '-passlogfile', Z + '/zwei', '-an', '-f', 'null', '-'], check=True)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *g, *v, '-pass', '2', '-passlogfile', Z + '/zwei', '-map', '1:a', '-c:a', 'aac', '-b:a', f'{audio}k', '-ar', '48000', '-t', f'{DAUER:.3f}', '-movflags', '+faststart', f'{Z}/{name}.mp4'], check=True); print('  ', name, k, 'kbit/s', round(os.path.getsize(f'{Z}/{name}.mp4') / 1e6, 2), 'MB')
    Image.fromarray(bild_(*STAND)[..., ::-1]).save(Z + '/pflock.webp', quality=82, method=6)
STAND = ('p5', 4.1, 99)  # (the still before the film starts: the garden in its true size on the lawn)


if __name__ == '__main__':
    if 'bild' in WAS: schneide([q for q in WAS if q in AB])
    if 'ton' in WAS: ton_()
    if 'fertig' in WAS: fertig()
    print('film', DAUER, 's')
