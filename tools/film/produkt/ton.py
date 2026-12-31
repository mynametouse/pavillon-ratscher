"""ton.py: how the product film sounds: voice, music and what one hears in the garden, put together so that the voice is always understood. docs/planer/produktfilm.md
  mische(plan, length, out.wav)     plan: { voice: [(second, part)], music: [(second, from, to, dB)], sounds: [(second, name, dB, pan, {…})] }"""
import os, subprocess
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, fftconvolve

R = 48000; W = os.environ.get('FILMWERK', '/home/claude/work/produktfilm'); SND = os.environ.get('SND', '/home/claude/natur/entwurf/viz3/dist/snd'); Q = '/home/claude/work/film2/quellen'
rng = np.random.default_rng(7); db = lambda v: 10 ** (v / 20)
# the parts of the recording (seconds): what is said in one breath
SAGT = {'vor1': (0.0, 2.87), 'vor2': (3.2, 4.75), 'adresse': (5.26, 6.82), 'findet': (7.24, 9.05), 'grenze': (9.24, 10.09), 'haus': (10.1, 10.92), 'baeume': (10.98, 11.72), 'sekunden': (12.03, 14.6), 'drei': (14.78, 15.68), 'klick': (16.0, 18.92), 'rosen': (19.06, 20.12), 'meer': (20.26, 21.24),
        'kinder': (21.48, 22.28), 'wasser': (22.42, 23.22), 'geh': (23.5, 25.56), 'hoer': (25.75, 27.05), 'baum': (27.34, 28.44), 'weg': (28.56, 29.55), 'feuer': (29.69, 30.78), 'laube': (31.06, 32.23), 'sauna': (32.24, 33.16), 'glas': (33.18, 34.12), 'regen': (34.39, 35.74), 'sonne': (35.76, 37.2),
        'bild': (37.48, 38.88), 'zieh': (39.0, 40.18), 'wachsen': (40.4, 42.34), 'fruehling': (42.48, 43.42), 'schnee': (43.46, 44.25), 'zehn': (44.48, 45.62), 'erntest': (45.84, 47.24), 'kostet': (47.4, 48.7), 'plan': (48.86, 50.26), 'dunkel': (50.54, 51.6), 'licht': (51.74, 52.62), 'dein': (52.85, 53.88), 'graebst': (54.06, 55.4)}


def lade(f):
    p = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ar', str(R), '-ac', '2', '-f', 'f32le', '-'], capture_output=True).stdout; return np.frombuffer(p, np.float32).reshape(-1, 2).copy()
_l = {}
def holen(f):
    if f not in _l: _l[f] = lade(f)
    return _l[f]
def band(x, a, b, o=2): return sosfilt(butter(o, [a, b], 'bandpass', fs=R, output='sos'), x, axis=0)
def tief(x, a, o=2): return sosfilt(butter(o, a, 'lowpass', fs=R, output='sos'), x, axis=0)
def hoch(x, a, o=2): return sosfilt(butter(o, a, 'highpass', fs=R, output='sos'), x, axis=0)
def zeit(s): return np.arange(int(s * R)) / R
def stereo(x, pan=0.0): a = (pan + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
def raum(x, s=1.1, nass=0.25):
    n = int(s * R); h = rng.normal(size=(n, 2)) * np.exp(-zeit(s) * 5.5 / s)[:, None]; h = hoch(tief(h, 6500), 220); h /= np.sqrt((h ** 2).sum(0)); w = np.stack([fftconvolve(x[:, i], h[:, i]) for i in (0, 1)], 1); y = np.zeros_like(w); y[:len(x)] = x; return y + w * nass


# ---- made here ----
def taste(o):
    t = zeit(0.09); g = rng.uniform(0.9, 1.12); x = band(rng.normal(size=len(t)), 1500 * g, 5200 * g) * np.exp(-t * 170) * 0.9 + np.sin(2 * np.pi * 190 * g * t) * np.exp(-t * 95) * 0.5; x[int(0.045 * R):] += (band(rng.normal(size=len(t)), 2200, 6000) * np.exp(-t * 260) * 0.35)[:len(t) - int(0.045 * R)]; return x * rng.uniform(0.7, 1)
def klick(o):
    t = zeit(0.2); x = band(rng.normal(size=len(t)), 1800, 7000) * np.exp(-t * 520) * 1.3 + np.sin(2 * np.pi * 1250 * t) * np.exp(-t * 320) * 0.4; d = int(0.085 * R); y = x.copy(); y[d:] += x[:-d] * 0.55; return y
def wusch(o):
    s, a, b = o.get('s', 1.4), o.get('a', 180), o.get('b', 2600); t = zeit(s); n = rng.normal(size=(len(t), 2)); y = np.zeros_like(n); k = 24; L = len(t) // k; m = o.get('spitze', 0.62)
    f = lambda u: a * (b / a) ** np.sin(np.pi * min(1, u / m) / 2) if u < m else b * (a * 1.6 / b) ** ((u - m) / (1 - m))
    for i in range(k + 1):
        c = f(i / k); q = sosfilt(butter(2, [c * 0.6, min(20000, c * 1.7)], 'bandpass', fs=R, output='sos'), n, axis=0); w = np.clip(1 - np.abs(np.arange(len(t)) - i * L) / L, 0, 1); y += q * w[:, None]
    e = np.interp(t / s, [0, m * 0.55, m, 1], [0, 0.35, 1, 0]) ** 1.5; return y * e[:, None] * 0.8
def glocke(o):
    y = np.zeros((int(2.6 * R), 2))
    for i, n in enumerate(o.get('n', [85])):
        f = 440 * 2 ** ((n - 69) / 12); t = zeit(2.2); x = sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * d) for m, a, d in ((1, 1, 2.6), (2.0, 0.42, 4.2), (3.01, 0.18, 7), (4.2, 0.08, 12))) * (1 - np.exp(-t * 900)); d = int(i * o.get('d', 0.09) * R); q = stereo(x * 0.35, 0.5 * np.sin(i * 1.7)); y[d:d + len(q)] += q[:len(y) - d]
    return raum(y, 1.6, 0.4)
def plumps(o): t = zeit(0.7); f = 48 + 60 * np.exp(-t * 22); x = np.sin(2 * np.pi * np.cumsum(f) / R) * np.exp(-t * 9) + tief(rng.normal(size=len(t)), 700) * np.exp(-t * 26) * 1.3 + band(rng.normal(size=len(t)), 1500, 5000) * np.exp(-t * 14) * 0.10; return raum(stereo(x), 0.5, 0.12)
def plopp(o): t = zeit(0.16); f = 420 + 620 * (1 - np.exp(-t * 38)); return raum(stereo(np.sin(2 * np.pi * np.cumsum(f) / R) * np.exp(-t * 30) * 0.7, o.get('p', 0)), 0.6, 0.2)
def hammer(o): t = zeit(0.25); g = rng.uniform(0.9, 1.15); x = band(rng.normal(size=len(t)), 700 * g, 3800 * g) * np.exp(-t * 60) + np.sin(2 * np.pi * 310 * g * t) * np.exp(-t * 48) * 0.8 + np.sin(2 * np.pi * 2350 * g * t) * np.exp(-t * 75) * 0.25; return raum(stereo(x * 0.8, rng.uniform(-0.4, 0.4)), 0.7, 0.18)
def papier(o):
    s = o.get('s', 0.5); t = zeit(s); e = np.interp(t, np.linspace(0, s, 26), np.abs(rng.normal(size=26)) * np.sin(np.linspace(0.1, np.pi, 26)) + 0.05); return stereo(band(rng.normal(size=len(t)), 1400, 9000) * e * 0.55, 0.1)
def streichholz(o): t = zeit(1.3); x = band(rng.normal(size=len(t)), 1800, 9000) * (np.exp(-((t - 0.09) / 0.05) ** 2) * 1.0 + np.clip((t - 0.16) / 0.07, 0, 1) * np.exp(-(t - 0.16).clip(0) * 4.2) * 0.9); return stereo(x * 0.6)
def biene(o):
    s = o.get('s', 3); t = zeit(s); y = np.zeros((len(t), 2))
    for i in range(o.get('n', 4)):
        f = 205 + 38 * rng.random() + 6 * np.sin(2 * np.pi * (0.7 + rng.random()) * t + i) + 3 * np.sin(2 * np.pi * 7 * t + 2 * i); ph = 2 * np.pi * np.cumsum(f) / R; x = sum(np.sin(m * ph) / m ** 1.1 for m in range(1, 9)); l = 0.5 + 0.5 * np.sin(2 * np.pi * (0.22 + 0.3 * rng.random()) * t + 6 * rng.random()); p = np.sin(2 * np.pi * 0.21 * t + i * 1.9); a = (p + 1) * np.pi / 4
        y += np.stack([x * np.cos(a), x * np.sin(a)], 1) * (l ** 2)[:, None] * 0.16
    return band(y, 150, 3600)
def schwung(o): t = zeit(o.get('s', 2.2)); f = 38 + 30 * (t / t[-1]); x = np.sin(2 * np.pi * np.cumsum(f) / R) * np.sin(np.pi * (t / t[-1]) ** 1.6) ** 1.4; return stereo(x * 0.9)
def aus_datei(o):
    x = holen(o['f']); a, s = o.get('ab', 0), o.get('s'); x = x[int(a * R):]
    if s and len(x) < s * R: x = np.vstack([x] * int(np.ceil(s * R / len(x))))
    x = x[:int(s * R)] if s else x; g = o.get('g')
    if g: i = np.arange(0, len(x) - 1, g); x = np.stack([np.interp(i, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
    return x.copy()
MACHT = dict(taste=taste, klick=klick, wusch=wusch, glocke=glocke, plumps=plumps, plopp=plopp, hammer=hammer, papier=papier, streichholz=streichholz, biene=biene, schwung=schwung, datei=aus_datei)


def blende(x, ein, aus_): n = len(x); e = np.ones(n); a, b = min(n, int(ein * R)), min(n, int(aus_ * R)); e[:a] *= np.sin(np.linspace(0, np.pi / 2, a)) if a else 1; e[n - b:] *= np.cos(np.linspace(0, np.pi / 2, b)) if b else 1; return x * (e[:, None] if x.ndim > 1 else e)
def huelle(x, ms=60): m = np.abs(x).max(1) if x.ndim > 1 else np.abs(x); return np.sqrt(np.maximum(0, tief(m ** 2, 1000 / ms / 2, 1)))


def pegel(x): return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9)


def mische(plan, D, ziel, still=False, abstand=14.0, spuren=None):
    """abstand: how many dB music and garden lie below the voice while somebody speaks (250 … 8000 Hz)"""
    N = int(D * R); V, M, G, S = (np.zeros((N, 2)) for _ in range(4)); st = holen(W + '/ton/stimme_roh.mp3')
    def rein(Z, t, x): i = int(round(t * R)); j = max(0, -i); i = max(0, i); x = x[j:]; n = min(len(x), N - i); Z[i:i + n] += x[:n] if n > 0 else 0
    saetze = []
    for t, was in plan['stimme']:  # (every sentence nearly as loud as the others: a fifth of the difference stays, that is how she speaks)
        a, b = SAGT[was]; x = st[int(a * R):int(b * R)].astype(np.float64); h = huelle(band(x, 200, 7000), 50); l = pegel(x[h > h.max() * db(-22)]); rein(V, t, blende(x * db((-20 - l) * 0.8), 0.012, 0.03)); saetze.append((t + 0.05, t + b - a - 0.05))
    V = hoch(V, 75); V = V + band(V, 2500, 6500) * 0.10; V *= db(-19.5) / np.sqrt((V[np.abs(V).max(1) > 0.02] ** 2).mean() + 1e-12); k = huelle(V, 90); lim = db(-13.5); V *= (np.where(k > lim, (lim / np.maximum(k, 1e-9)) ** 0.45, 1))[:, None]
    mu = holen(W + '/musik/felicity.mp3')
    for t, a, b, d, ein, aus_ in plan['musik']: rein(M, t - ein, blende(mu[int((a - ein) * R) if a > ein else 0:int((b + aus_) * R)].astype(np.float64), ein, aus_) * db(d))
    if plan.get('kurve'): T, d = zip(*plan['kurve']); M *= db(np.interp(np.arange(N) / R, T, d))[:, None]
    for q in plan['toene']:
        t, name, d = q[:3]; o = q[3] if len(q) > 3 else {}; x = MACHT[name](o); x = stereo(x, o.get('p', 0)) if x.ndim == 1 else x; x = blende(x.astype(np.float64), o.get('ein', 0.002), o.get('aus', 0.02)); rein(G if name == 'datei' and o.get('bett') else S, t, x * db(d))
    # music and garden step back while somebody speaks: as far as this sentence needs it, softly, beginning a little before; sentences close to each other are one
    L = []
    for a, b in sorted(saetze):
        if L and a - L[-1][1] < 0.8: L[-1][1] = b
        else: L.append([a, b])
    vb, z = band(V, 250, 8000, 3), np.arange(N) / R; duck = {}
    for name, X, ab in (('M', M, abstand), ('G', G, abstand + 4), ("S", S, abstand - 2.5)):
        xb = band(X, 250, 8000, 3); g = np.zeros(N)
        for a, b in L:
            i, j = int(a * R), min(N, int(b * R)); vv = vb[i:j]; laut = huelle(vv, 40) > db(-45); v = pegel(vv[laut]) if laut.any() else -30; f = max(0, min(17, pegel(xb[i:j]) + ab - v)); g = np.maximum(g, f * np.interp(z, [a - 0.5, a - 0.08, b + 0.1, b + 0.85], [0, 1, 1, 0]))
        g = tief(g, 3.0, 1); X *= db(-g)[:, None]; duck[name] = g
    y = hoch(V + M + G + S, 28); sf.write(ziel, y, R, subtype='FLOAT')
    i = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', ziel, '-af', 'ebur128=framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr; lufs = float(i.split('I:')[-1].split('LUFS')[0]); g = -15.0 - lufs; tmp = ziel[:-4] + '_x.wav'; subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', ziel, '-af', f'volume={g:.2f}dB,alimiter=limit=0.84:attack=4:release=90:level=disabled', '-c:a', 'pcm_s16le', tmp], check=True); os.replace(tmp, ziel)
    if spuren: [sf.write(f'{spuren}_{n}.wav', (X * db(g)).astype(np.float32), R) for n, X in (('stimme', V), ('musik', M), ('garten', G), ('toene', S))]
    if not still:
        r = lambda X, a, b: pegel(band(X, 250, 8000, 3)[int(a * R):int(b * R)]); print(f'loudness {lufs:.1f} → -15.0 LUFS'); vb, rb, mb = (band(X, 250, 8000, 3) for X in (V, M + G + S, M))
        for a, b in L: i, j = int(a * R), int(b * R); print(f'  {a:6.1f} … {b:6.1f}  voice {pegel(vb[i:j]) + g:6.1f}  all the rest {pegel(vb[i:j]) - pegel(rb[i:j]):5.1f} dB below, music {pegel(vb[i:j]) - pegel(mb[i:j]):5.1f}')
    return y
