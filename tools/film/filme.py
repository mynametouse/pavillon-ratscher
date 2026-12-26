#!/usr/bin/env python3
"""The cut of the three longer films – planning the garden, the workshop, enjoying it (docs/features/natur-filme.md).

  python3 tools/film/filme.py roh <pictures: folder with <scene>/<number>.jpg> <raw: folder> [scene …]
      the drawn pictures of a scene and, between them, the ones worked out from their movement (zwischen.py) → <raw>/<scene>.mp4, 25 a second, nearly without loss
  python3 tools/film/filme.py film <plan: garten | werkstatt | geniessen> <raw> <sources> <out> [--bild 540,1230,…] [--ton] [--liste]
      --bild   only these pictures of the finished film, as <out>/probe_<number>.jpg      --ton   only the sound      --liste   only when what is seen and said

A plan (tools/film/plaene/<name>.py) is a list of shots. A shot: s: a scene, or p: a page of the planner (a still, 1920 × 1080); t: its seconds; ab: where it begins in the
scene; tempo; weich: how many pictures the dissolve at its beginning takes (0: a cut); w: [(sentence, seconds after the shot's beginning)]; text: a line at the lower left;
taste: [(key, from, to)]; hin: the pointer goes to what is clicked there; zoom: [from, to] of (x, y, how near) with x, y in 0 … 1; maus: [(seconds, x, y)] in the page's 1280 × 720, klick: when it is pressed; ton: {sound: how loud};
spur: the pointer as it was filmed (<raw>/<scene>.json); kapitel: the name of the chapter that begins here.
The voice: <sources>/<name>.mp3 with its sentences in <name>.json, one or several recordings (stimme)."""
import importlib.util, json, os, shutil, subprocess, sys
import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from schnitt import FARBE, misch, misch_maske, weich
from zwischen import mitte

B, H, FPS = 1280, 720, 25
RGB = ['-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{B}x{H}', '-r', str(FPS), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p']


# ---- the pictures of a scene, and the ones between them ----
def sprung(A, C):
    """Another view altogether (the picture jumps from behind him to his own eyes): nothing to work out in between."""
    a, c = (cv2.resize(cv2.cvtColor(q, cv2.COLOR_BGR2GRAY), (96, 54), interpolation=cv2.INTER_AREA).astype(np.int16) for q in (A, C)); return float(np.abs(a - c).mean()) > 20


def roh(bilder, ziel, szene):
    d = os.path.join(bilder, szene); L = sorted(int(f[:5]) for f in os.listdir(d) if f.endswith('.jpg') and f[:5].isdigit()); S = [f for f in os.listdir(d) if f == 'maus.json' or (f.endswith('.jpg') and not f[:5].isdigit())]
    if S and not L:  # pages of the planner: stills with a name
        z = os.path.join(ziel, 'seiten', szene); os.makedirs(z, exist_ok=True); [shutil.copy(os.path.join(d, f), z) for f in S]; return print(szene, len(S), 'pages')
    if not L: return print('nothing drawn', szene)
    aus = os.path.join(ziel, szene + '.mp4'); p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', *RGB, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '15', '-g', '25', *FARBE, aus], stdin=subprocess.PIPE)
    lies = lambda n: cv2.imread(os.path.join(d, f'{n:05d}.jpg')); a, A = L[0], lies(L[0]); luecke = [(x, y) for x, y in zip(L, L[1:]) if y - x > 4]; p.stdin.write(A.tobytes()); z = 1
    if a: print('note', szene, 'begins only at', a)
    for b in L[1:]:
        C = lies(b)
        if C is None or C.shape[:2] != (H, B): print('note bad picture', szene, b); continue
        schnitt = sprung(A, C)
        if schnitt: print('  cut', szene, a, '→', b)
        for k in range(1, b - a): t = k / (b - a); p.stdin.write(((A if t <= 0.5 else C) if schnitt else mitte(A, C, t) if b - a <= 4 else misch(A, C, t)).tobytes()); z += 1
        p.stdin.write(C.tobytes()); z += 1; a, A = b, C
    if os.path.exists(os.path.join(d, 'spur.json')): json.dump(json.load(open(os.path.join(d, 'spur.json'))), open(os.path.join(ziel, szene + '.json'), 'w'))
    p.stdin.close(); p.wait(); print(szene, len(L), 'drawn →', z, 'pictures,', os.path.getsize(aus) // 1000, 'KB', ('gaps ' + str(luecke)) if luecke else '', flush=True)


class Szene:
    """The pictures of one scene, read one after the other."""
    def __init__(s, datei):
        s.c = cv2.VideoCapture(datei); s.n = int(s.c.get(cv2.CAP_PROP_FRAME_COUNT)); s.pos, s.im = -1, None
        if not s.n: raise SystemExit('missing: ' + datei)
    def __call__(s, n):
        n = min(s.n - 1, max(0, n))
        if n == s.pos: return s.im
        if n < s.pos or n > s.pos + 60: s.c.set(cv2.CAP_PROP_POS_FRAMES, n); s.pos = n - 1
        while s.pos < n - 1: s.c.grab(); s.pos += 1
        ok, im = s.c.read(); s.pos = n; s.im = im if ok else s.im
        return s.im


# ---- what is laid over the picture ----
class Drauf:
    def __init__(s, quellen):
        s.datei = os.path.join(quellen, 'schrift.ttf'); s.lager = {}
        # a pointer as on every screen, drawn large and made smaller
        g = Image.new('RGBA', (200, 200), 0); D = ImageDraw.Draw(g); P = [(30, 20), (30, 150), (62, 121), (84, 170), (106, 160), (85, 113), (128, 110)]
        D.polygon(P, fill=(20, 20, 20, 255)); D.line(P + [P[0]], fill=(255, 255, 255, 255), width=9, joint='curve'); g = np.asarray(g.resize((50, 50), Image.LANCZOS)); s.zeiger = (g[..., :3][..., ::-1].copy(), g[..., 3].copy())
    def schrift(s, gr): return s.lager.setdefault(('f', gr), ImageFont.truetype(s.datei, gr))
    def _zeile(s, text, art):
        k = (text, art)
        if k not in s.lager:
            f = s.schrift({'gross': 58, 'klein': 34, 'zeile': 27, 'dank': 19}[art]); x0, y0, x1, y1 = f.getbbox(text); w = x1 - x0; x = 60 if art == 'klein' else (B - w) // 2; y = {'gross': int(H * 0.38), 'klein': H - 104, 'zeile': int(H * 0.52), 'dank': H - 48}[art]
            a = Image.new('L', (B, H), 0); ImageDraw.Draw(a).text((x - x0, y), text, font=f, fill=255); a = np.asarray(a); q = cv2.GaussianBlur(a, (0, 0), 6 if art == 'klein' else 11)
            q = cv2.max(cv2.convertScaleAbs(q, alpha=1.5), cv2.convertScaleAbs(cv2.GaussianBlur(a, (0, 0), 2), alpha=0.8)); ys, xs = np.where(q > 2); r = (max(0, ys.min()), ys.max() + 1, max(0, xs.min()), xs.max() + 1)
            s.lager[k] = (a[r[0]:r[1], r[2]:r[3]], q[r[0]:r[1], r[2]:r[3]], r)
        return s.lager[k]
    def text(s, im, text, art, k):
        if k <= 0: return
        a, q, (y0, y1, x0, x1) = s._zeile(text, art); t = im[y0:y1, x0:x1]
        t = misch_maske(t, np.full_like(t, 14), cv2.convertScaleAbs(q, alpha=(0.55 if art == 'klein' else 0.7) * k)); im[y0:y1, x0:x1] = misch_maske(t, np.full_like(t, (236, 246, 252)), cv2.convertScaleAbs(a, alpha=k))
    def tasten(s, im, L):
        """Keys side by side in the lower middle: [(name, how much of it is there)]."""
        bild = [s._taste(n) for n, _ in L]; x = (B - sum(b[0].shape[1] for b in bild) - 10 * (len(bild) - 1)) // 2
        for (rgb, a), (_, k) in zip(bild, L):
            h, w = a.shape; y = H - 40 - h; t = im[y:y + h, x:x + w]; im[y:y + h, x:x + w] = misch_maske(t, rgb, cv2.convertScaleAbs(a, alpha=k)); x += w + 10
    def _taste(s, n):
        k = ('t', n)
        if k not in s.lager:
            f = s.schrift(30); x0, y0, x1, y1 = f.getbbox(n); w = max(58, x1 - x0 + 34); g = Image.new('RGBA', (w * 3, 180), 0); D = ImageDraw.Draw(g)
            D.rounded_rectangle((3, 9, w * 3 - 3, 177), 30, fill=(12, 16, 12, 150)); D.rounded_rectangle((6, 3, w * 3 - 6, 162), 27, fill=(250, 248, 240, 236)); g = g.resize((w, 60), Image.LANCZOS); D = ImageDraw.Draw(g); D.text(((w - (x1 - x0)) / 2 - x0, 27 - (y0 + y1) / 2), n, font=f, fill=(34, 48, 36, 255))
            g = np.asarray(g); s.lager[k] = (g[..., :3][..., ::-1].copy(), g[..., 3].copy())
        return s.lager[k]
    def maus(s, im, x, y, druck):
        if druck is not None and 0 <= druck < 1:
            lage = im.copy(); cv2.circle(lage, (int(x * 8), int(y * 8)), int((7 + 24 * weich(druck)) * 8), (255, 255, 255), 3, cv2.LINE_AA, 3); cv2.addWeighted(lage, 0.75 * (1 - druck), im, 1 - 0.75 * (1 - druck), 0, im)
        rgb, a = s.zeiger; h, w = a.shape; M = np.float32([[1, 0, x % 1], [0, 1, y % 1]]); a = cv2.warpAffine(a, M, (w, h)); rgb = cv2.warpAffine(rgb, M, (w, h)); X, Y = int(x) - 7, int(y) - 5
        x0, y0, x1, y1 = max(0, X), max(0, Y), min(B, X + w), min(H, Y + h)
        if x1 > x0 and y1 > y0: t = im[y0:y1, x0:x1]; im[y0:y1, x0:x1] = misch_maske(t, rgb[y0 - Y:y1 - Y, x0 - X:x1 - X], a[y0 - Y:y1 - Y, x0 - X:x1 - X])


def bei(L, t):
    """Between the points [(time, x, y, …)], softly from one to the next."""
    if t <= L[0][0]: return L[0][1:]
    for a, b in zip(L, L[1:]):
        if t < b[0]: k = weich((t - a[0]) / max(1e-6, b[0] - a[0])); return tuple(u + (v - u) * k for u, v in zip(a[1:], b[1:]))
    return L[-1][1:]


def heller(g):
    """hell: what the camera drew too dark, lifted by this gamma; the blacks stay black, the lights where they are."""
    if g not in _hell: x = np.arange(256) / 255; y = x ** (1 / g); k = np.clip(x / 0.05, 0, 1); _hell[g] = np.clip((x + (y - x) * (0.35 + 0.65 * k)) * 255 + 0.5, 0, 255).astype(np.uint8)
    return _hell[g]


_hell = {}


class Film:
    def __init__(s, plan, rohes, quellen):
        s.P, s.roh, s.q = plan, rohes, quellen; s.S, s.lager, s.drauf = [], {}, Drauf(quellen); n = 0
        s.W = []  # the sentences of all recordings one after the other: (plan['stimme'][1] begins after the last one of plan['stimme'][0])
        for v in plan['stimme']: s.W += [dict(w, datei=v + '.mp3') for w in json.load(open(os.path.join(quellen, v + '.json')))]
        for q in plan['bilder']: q = dict(q); q['a'], q['n'] = n, round(q['t'] * FPS); n += q['n']; s.S.append(q)
        s.zeigt(); s.N = n; s.sagt = sorted([(q['a'] / FPS + t, i, z) for z, q in enumerate(s.S) for i, t in q.get('w', [])]); s.pruefe()
    def zeigt(s):
        """hin: the pointer goes to what is clicked on this page (maus.json beside the stills) and clicks just before the next one comes; there it stays."""
        for z, q in enumerate(s.S):
            if not q.get('p') or q.get('maus'): continue
            v = s.S[z - 1].get('_ziel') if z else None; d, n = q['p'].split('/'); f = os.path.join(s.roh, 'seiten', d, 'maus.json'); e = (json.load(open(f)) if os.path.exists(f) else {}).get(n) if q.get('hin') else None
            if q.get('hin') and not e: print('note nothing to click on', q['p'])
            if e: v = v or (e[0] + 150, e[1] + 120); T = q['t']; q.update(maus=[(0, *v), (max(0.2, T - 1.6), *v), (T - 0.55, *e)], klick=T - 0.36, _ziel=tuple(e))
            elif v: q.update(maus=[(0, *v)], _ziel=v)
    def pruefe(s):
        da = [i for _, i, _ in s.sagt]; fehlt = [i for i in range(len(s.W)) if i not in da and s.W[i]['datei'] != 'mehr.mp3']  # (mehr: what was said later, for all the films)
        if fehlt: print('note sentences not said:', fehlt)
        for (t, i, _), (u, j, _) in zip(s.sagt, s.sagt[1:]):
            e = t + s.W[i]['bis'] - s.W[i]['von']
            if u < e + 0.12: print(f'note sentence {j} begins {e + 0.12 - u:.2f} s too early: „{s.W[j]["text"][:50]}“')
        if s.sagt and s.sagt[-1][0] + s.W[s.sagt[-1][1]]['bis'] - s.W[s.sagt[-1][1]]['von'] > s.N / FPS: print('note the last sentence is longer than the film')
    def liste(s):
        for z, q in enumerate(s.S):
            print(f"{q['a'] / FPS:6.1f}  {q.get('s') or q.get('p'):14s} {q['t']:4.1f}", '  '.join(f"[{t - q['a'] / FPS:.1f}] {s.W[i]['text']}" for t, i, y in s.sagt if y == z), ('| ' + q['kapitel']) if q.get('kapitel') else '')
        print('together', s.N / FPS, 's; spoken', round(sum(s.W[i]['bis'] - s.W[i]['von'] for _, i, _ in s.sagt), 1), 's')
    def quelle(s, q):
        k = q.get('s') or q['p']
        if k not in s.lager:
            if len(s.lager) > 5: s.lager.pop(next(iter(s.lager)))
            if q.get('s'): s.lager[k] = Szene(os.path.join(s.roh, k + '.mp4'))
            else:
                im = cv2.imread(os.path.join(s.roh, 'seiten', k + '.jpg'))
                if im is None: raise SystemExit('missing page ' + k)
                s.lager[k] = im
        return s.lager[k]
    def bild(s, z, f):
        """Shot z, f pictures after its beginning (below 0 and beyond its end too: for the dissolves)."""
        q = s.S[z]; Q = s.quelle(q); t = f / FPS; k = t / q['t']
        if q.get('folge'):  # pictures that stand, each laid over the one before: [seconds each, seconds of the dissolve]
            je, w = q['folge']; i = int(max(0, t) // je); r = max(0, t) - i * je; im = Q(i); im = misch(im.copy(), Q(i + 1), weich((r - je + w) / w)) if r > je - w else im
        elif q.get('s'): im = Q(round((q.get('ab', 0.3) + t * q.get('tempo', 1)) * FPS))
        else: im = Q
        if q.get('zoom') or im.shape[1] != B:
            a, e = q.get('zoom', [(0.5, 0.5, 1), (0.5, 0.5, 1)]); u = weich(k) if q.get('p') else min(1, max(0, k)); x, y, g = (v + (w - v) * u for v, w in zip(a, e)); h, w = im.shape[:2]; m = B / w * g; x = min(1 - 0.5 / g, max(0.5 / g, x)); y = min(1 - 0.5 / g, max(0.5 / g, y))
            q['_z'] = (x, y, g); im = cv2.warpAffine(im, np.float32([[m, 0, B / 2 - x * w * m], [0, m, H / 2 - y * h * m]]), (B, H), flags=cv2.INTER_AREA if m < 0.8 else cv2.INTER_LINEAR if m <= 1 else cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        else: im = im.copy()
        if q.get('hell'): im = cv2.LUT(im, heller(q['hell']))
        if q.get('spur'):
            if q['spur'] is True: q['spur'] = json.load(open(os.path.join(s.roh, q['s'] + '.json')))
            L = q['spur']; i = min(len(L) - 1, max(0, round((q.get('ab', 0.3) + t * q.get('tempo', 1)) * FPS))); j = next((j for j in range(i, max(-1, i - 10), -1) if L[j][2] and (j == 0 or not L[j - 1][2])), None); s.drauf.maus(im, L[i][0], L[i][1], (i - j) / 10 if j is not None else None)
        if q.get('maus'):
            x, y = bei(q['maus'], t); zx, zy, g = q.get('_z', (0.5, 0.5, 1)); d = [t - c for c in np.atleast_1d(q.get('klick', []))]; d = [c / 0.4 for c in d if 0 <= c < 0.4]; s.drauf.maus(im, (x - zx * B) * g + B / 2, (y - zy * H) * g + H / 2, d[0] if d else None)
        T = [(n, min(weich((t - a) / 0.25), weich((e - t) / 0.3))) for n, a, e in q.get('taste', []) if a <= t < e]
        if T: s.drauf.tasten(im, T)
        for text, a, e, art in ([(q['text'], 0.35, q['t'] - 0.3, 'klein')] if isinstance(q.get('text'), str) else q.get('text', [])): s.drauf.text(im, text, art, min(weich((t - a) / (0.3 if art == 'klein' else 0.65)), weich((e - t) / 0.45)))
        return im
    def __call__(s, n):
        z = next(i for i, q in enumerate(s.S) if q['a'] <= n < q['a'] + q['n']); q = s.S[z]; im = s.bild(z, n - q['a']); w = q.get('weich', 12) if z else 0; v = s.S[z + 1].get('weich', 12) if z + 1 < len(s.S) else 0
        if z and w and n < q['a'] + w / 2: p = s.S[z - 1]; im = misch(s.bild(z - 1, n - p['a']), im, weich((n - q['a']) / w + 0.5 + 0.5 / w))
        elif v and n >= q['a'] + q['n'] - v / 2: e = q['a'] + q['n']; im = misch(im, s.bild(z + 1, n - e), weich((n - e) / v + 0.5 + 0.5 / v))
        # who sang and who spoke, at the end (what their licences ask for)
        if s.P.get('dank') and n >= s.N - 5 * FPS: s.drauf.text(im, f'Musik: „{s.P["dank"]}“ von Kevin MacLeod (incompetech.com), CC BY 4.0 · Stimme: elevenlabs.io', 'dank', weich((n - s.N + 5 * FPS) / 15))
        # out of the dark, and into it at the end
        k = min(weich((n + 2) / 24), weich((s.N - n) / 30)); return im if k >= 1 else cv2.convertScaleAbs(im, alpha=k)

    def ton(s, aus):
        """Voice, music (softer while somebody speaks) and what one hears there → a wav."""
        q, D = lambda f: os.path.join(s.q, f), s.N / FPS; E, F, A = [], [], []; n = len(s.sagt); V = s.P['stimme']
        for e, v in enumerate(V):
            L = [i for i, (_, j, _) in enumerate(s.sagt) if s.W[j]['datei'] == v + '.mp3']; E += ['-i', q(v + '.mp3')]
            F.append(f'[{e}:a]aformat=sample_rates=48000:channel_layouts=mono,highpass=f=70,acompressor=threshold=-20dB:ratio=2.2:attack=8:release=140:makeup=1.6,asplit={len(L)}' + ''.join(f'[v{i}]' for i in L))
        for i, (t, j, _) in enumerate(s.sagt):
            a, b = max(0, s.W[j]['von'] - 0.05), s.W[j]['bis'] + 0.1; F.append(f'[v{i}]atrim={a:.3f}:{b:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.03,afade=t=out:st={b - a - 0.09:.3f}:d=0.09,adelay={round(max(0, t - 0.05) * 1000)}:all=1[w{i}]')
        F.append(''.join(f'[w{i}]' for i in range(n)) + f'amix=inputs={n}:normalize=0,apad=whole_dur={D},aformat=channel_layouts=stereo,asplit=2[sprache][seite]')
        for i, (f, ab, von, bis, laut) in enumerate(s.P['musik']):
            E += ['-i', q(f)]; F.append(f'[{len(V) + i}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim={ab}:{ab + bis - von},asetpts=PTS-STARTPTS,afade=t=in:d={0.8 if not i else 3},afade=t=out:st={bis - von - 4.5:.2f}:d=4.5,volume={laut},adelay={round(von * 1000)}:all=1[mm{i}]')
        m = len(s.P['musik']); F.append(''.join(f'[mm{i}]' for i in range(m)) + f'amix=inputs={m}:normalize=0,apad=whole_dur={D}[m0];[m0][seite]sidechaincompress=threshold=0.025:ratio=3:attack=90:release=800:makeup=1[musik]')
        # a sound that goes on over several shots is one piece
        for z in s.S:
            for f, laut in z.get('ton', {}).items():
                a, b = z['a'] / FPS, (z['a'] + z['n']) / FPS; da = next((x for x in A if x[0] == f and abs(x[2] - a) < 0.05), None)
                if da and abs(da[3] - laut) < 0.02: da[2] = b
                else: A.append([f, a, b, laut])
        for i, (f, a, b, laut) in enumerate(A):
            a, b = max(0, a - 0.5), min(D, b + 0.5); d = b - a; E += ['-stream_loop', '-1', '-i', q(f)]; F.append(f'[{len(V) + m + i}:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim={(i * 3.7) % 9:.2f}:{(i * 3.7) % 9 + d:.2f},asetpts=PTS-STARTPTS,afade=t=in:d={min(1.0, d / 3):.2f},afade=t=out:st={d - min(1.2, d / 3):.2f}:d={min(1.2, d / 3):.2f},volume={laut},adelay={round(a * 1000)}:all=1[n{i}]')
        F.append('[sprache][musik]' + ''.join(f'[n{i}]' for i in range(len(A))) + f'amix=inputs={2 + len(A)}:normalize=0,atrim=0:{D},loudnorm=I=-16:TP=-1.5:LRA=11,aresample=48000[aus]')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *E, '-filter_complex', ';'.join(F), '-map', '[aus]', aus], check=True)

    def beilagen(s, ziel):
        """The chapters and what is said, for the player: <name>.json."""
        n = s.P['name']
        json.dump({'titel': s.P['titel'], 'dauer': round(s.N / FPS, 1), 'kapitel': [[round(q['a'] / FPS, 1), q['kapitel']] for q in s.S if q.get('kapitel')],
                   'saetze': [[round(t, 2), round(t + s.W[i]['bis'] - s.W[i]['von'] + 0.4, 2), s.W[i]['text']] for t, i, _ in s.sagt]}, open(os.path.join(ziel, n + '.json'), 'w'), ensure_ascii=False)


def main():
    arg = [a for a in sys.argv[1:] if not a.startswith('--')]; opt = sys.argv[1:]
    if arg[0] == 'roh':
        os.makedirs(arg[2], exist_ok=True)
        for x in arg[3:] or sorted(x for x in os.listdir(arg[1]) if os.path.isdir(os.path.join(arg[1], x))): roh(arg[1], arg[2], x)
        return
    plan, rohes, quellen, aus = arg[1:5]; os.makedirs(aus, exist_ok=True); m = importlib.util.spec_from_file_location('plan', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'plaene', plan + '.py')); P = importlib.util.module_from_spec(m); m.loader.exec_module(P); f = Film(P.PLAN, rohes, quellen)
    if '--liste' in opt: return f.liste()
    if '--bild' in opt:
        for n in map(int, arg[5].split(',')): cv2.imwrite(os.path.join(aus, f'probe_{n:05d}.jpg'), f(n), [cv2.IMWRITE_JPEG_QUALITY, 88])
        return
    wav = os.path.join(aus, f'{plan}.wav'); f.ton(wav); f.beilagen(aus)
    if '--ton' in opt: return
    ziel = os.path.join(aus, f'{plan}.mp4'); rohfilm = os.path.join(aus, 'roh.mkv'); p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', *RGB, '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '8', *FARBE, rohfilm], stdin=subprocess.PIPE)
    for n in range(f.N):
        p.stdin.write(f(n).tobytes())
        if n % 1000 == 0: print(n, flush=True)
    p.stdin.close(); p.wait(); rate = os.environ.get('RATE', '1700k'); log = os.path.join(aus, 'pass')
    V = ['-c:v', 'libx264', '-preset', 'medium', '-b:v', rate, '-maxrate', '4500k', '-bufsize', '9000k', '-pix_fmt', 'yuv420p', *FARBE, '-g', '50', '-passlogfile', log]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', rohfilm, *V, '-pass', '1', '-an', '-f', 'null', '/dev/null'], check=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', rohfilm, '-i', wav, *V, '-pass', '2', '-c:a', 'aac', '-b:a', '128k', '-t', f'{f.N / FPS}', '-metadata', f"title={P.PLAN['titel']} (elevenlabs.io)", '-movflags', '+faststart', ziel], check=True)
    os.remove(rohfilm); print(plan, f.N / FPS, 's', os.path.getsize(ziel) // 1000, 'KB')


if __name__ == '__main__': main()
