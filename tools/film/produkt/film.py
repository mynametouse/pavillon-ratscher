"""film.py: the product film of the general planner, cut from real pictures of it. docs/planer/produktfilm.md
  python3 film.py <work folder> <out folder> [scene,scene | alles | fuegen]      one file for each scene (<out>/<nr>_<scene>.mp4), then <out>/bild.mp4 joined without a second encoding
The music (Scott Buckley, Felicity) has a bar every 3.0 s: every cut lies on a beat (0.75 s; schnitt.py). A scene whose pictures are not drawn yet stands in with a still (it says so)."""
import glob, json, math, os, subprocess, sys
import cv2, numpy as np
import karte as K
from bild import *
from schnitt import SCHNITT, LANG, AB as BEGINN

W, Z = sys.argv[1], sys.argv[2]; os.makedirs(Z, exist_ok=True); D = W + '/bilder/film_produkt/'; D2 = W + '/bilder2/film_produkt/'; PR = glob.glob(W + '/probe/*/film_produkt'); GRUEN = (225, 240, 205); fehlt = []
b = lambda t: int(t * FPS + 0.5)
_c = {}
def merk(f, wie=None):
    if f not in _c:
        if len(_c) > 14: _c.pop(next(iter(_c)))
        _c[f] = lies(f) if wie is None else cv2.imread(f, wie)
    return _c[f]


# ---- pictures that move: a drawn scene, or what stands in for it ----
def scharf(im, k=0.38): return cv2.addWeighted(im, 1 + k, cv2.GaussianBlur(im, (0, 0), 1.1), -k, 0)
def probe(garten, was): return next((f for f in (p + f'/{garten}/{was}.jpg' for p in PR) if os.path.exists(f)), None)
# what the film needs of each scene: the last version (bilder2) counts only when all of it is there, or it would grow sharp in the middle of a scene
BRAUCHT = dict(a1=(10, 103), a2=(8, 83), d=(74, 214), b_rosen=(7, 38), b_mittelmeer=(17, 48), b_kinder=(17, 48), b_wasser=(6, 37), f1=(36, 130), f2=(22, 59), g1=(6, 80), g2=(6, 80), h1=(8, 82), h3=(2, 38), h5=(16, 53), h6=(12, 49), i1=(0, 74), k1=(20, 57), l2=(12, 68), l3=(0, 159), e0=(0, 170), e1=(113, 187), qa=(0, 50), qb=(12, 74), s1=(0, 93))
_g = {}
def ganz(name):
    k = name.split('/')[0]; k = k[:-2] if k.endswith('_m') else k
    if k not in _g: _g[k] = k not in BRAUCHT or all(os.path.exists(f'{D2}{k}/{n:04d}.jpg') for n in range(BRAUCHT[k][0], BRAUCHT[k][1] + 1))
    return _g[k]
def wo(name): return next((d + name for d in ((D2, D) if ganz(name) else (D,)) if os.path.exists(d + name)), D + name)  # (the last version of a picture, or the one before)
def lauf(name, n, ersatz=None, zahl=None):
    """picture n of a drawn scene, 1920 × 1080"""
    f = wo(f'{name}/{n:04d}.jpg')
    if os.path.exists(f): im = cv2.imread(f); return scharf(im, 0.2) if im.shape[1] == B else scharf(groesse(im))
    if name not in fehlt: fehlt.append(name); print('   stands in:', name, 'from', n)
    L = sorted(glob.glob(D2 + f'{name}/*.jpg') or glob.glob(D + f'{name}/*.jpg'))
    if L and not ersatz: return groesse(cv2.imread(L[min(len(L) - 1, n)]))
    q = merk(probe(*ersatz)); return naeher(q, 1.02 + 0.05 * n / (zahl or 90), 0.5, 0.55)
def da(*L): return all(os.path.exists(wo(f'{name}/{n:04d}.jpg')) for name, n in L)


# ---- the main camera: large stills, and a garden that unrolls ----
def held(n):
    f = wo(f'held/{n}.jpg')
    if os.path.exists(f): return merk(f)
    if n not in fehlt: fehlt.append(n); print('   stands in:', n)
    g = n.split('_')[0]; q = probe(g if g != 'jahr' else 'naturgarten', 'tag_00'); return cv2.resize(merk(q or probe('leer', 'tag_1')), (2560, 1440))
_r = np.random.default_rng(11); RAU = sum(q * (lambda v: v / v.std())(cv2.resize(cv2.GaussianBlur(_r.normal(size=(H // 2, B // 2)).astype(np.float32), (0, 0), g), (B, H), interpolation=cv2.INTER_CUBIC)) for g, q in ((2.2, 0.55), (11, 0.9), (40, 0.7)))
def fern(n, weit=30.0):
    """how far everything lies from the house, 0 … 1 (weit metres); a little uneven, so that the light runs over the garden like water and not like a ruler"""
    f = wo(f'held/{n}_m.png'); k = f'm:{n}:{weit}'
    if k not in _c: m = cv2.imread(f, cv2.IMREAD_UNCHANGED) if os.path.exists(f) else None; m = cv2.resize(m[..., 0].astype(np.float32) / 255 * 60, (B, H), interpolation=cv2.INTER_AREA) if m is not None else np.clip(np.hypot(xx - 700, (yy - 760) * 1.8) / 1700, 0, 1) * 34; m = cv2.GaussianBlur(np.minimum(m, weit * 1.25), (0, 0), 5); _c[k] = np.clip((m + RAU * np.clip(m / 9, 0.15, 1)) / weit, 0, 1)
    return _c[k]
BIS = {'qb': 24.0}  # (metres that are white in the pictures of how far everything lies; all others: 60)
def fern2(name, n, weit=30.0):
    m = cv2.imread(wo(f'{name}_m/{n:04d}.png'), cv2.IMREAD_UNCHANGED); m = cv2.resize(m[..., 0].astype(np.float32) / 255 * BIS.get(name, 60.0), (B, H), interpolation=cv2.INTER_AREA); m = cv2.GaussianBlur(np.minimum(m, weit * 1.25), (0, 0), 5); return np.clip((m + RAU * np.clip(m / 9, 0.15, 1)) / weit, 0, 1)
def ueber(a, b_, n, k, m, licht, breit=0.13, glanz=0.3, weit=30.0):
    """one garden runs over the other while the camera moves: scene a before, b_ after, m the scene the distances belong to"""
    if k <= 0: return look(lauf(a, n), licht)
    if k >= 1: return look(lauf(b_, n), licht)
    return look(welle(lauf(a, n), lauf(b_, n), fern2(m, n, weit), k, breit, glanz), licht)
def stand(n, s, x=0.5, y=0.5): return naeher(held(n), s, x, y)
def flach(m, s, x=0.5, y=0.5): M = np.float32([[s, 0, B * x * (1 - s)], [0, s, H * y * (1 - s)]]); return cv2.warpAffine(m, M, (B, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def schild(y, text, k, unten=78):
    """the name of a garden, small, bottom left"""
    w = worte(text, 46); return lege(y, w, 62 - 14 * (1 - aus(k)), H - unten - w.shape[0] + 30, weich(k))


# ==== the scenes: (first second, last second, function(n, t, N) → picture) ====
def anfang(n, t, N):
    """the lawn as it is today; then the garden runs over it, from the house towards who is looking"""
    k = np.clip((t - 4.65) / 2.15, 0, 1); k = 0.35 * k + 0.65 * k * k * (3 - 2 * k); y = ueber('e0', 'e1', n, k, 'e1', 'gold', 0.13, 0.26, 24.0)
    return (y * weich((t + 0.06) / 0.5)).astype(np.uint8) if t < 0.46 else y
def a2(n, t, N): return look(lauf('a2', n + 8, ('naturgarten', 'gold_10')), 'gold')
def a1(n, t, N):
    """low in the meadow, and what the thing is called"""
    y = look(lauf('a1', n + 10, ('naturgarten', 'gold_00')), 'gold'); e = weich((t - 0.62) / 0.5) * (1 - weich((t - 3.35) / 0.4))
    if e > 0: y = (y * (1 - 0.26 * e * np.exp(-((yy / H - 0.25) / 0.2) ** 2)[..., None])).astype(np.uint8); w = worte('Plotanica', 168, schatten=0.5); lege(y, w, B / 2 - w.shape[1] / 2, 132 - 12 * (1 - aus((t - 0.62) / 0.7)), e)
    return y


# ---- the photograph becomes a place ----
def _proj(q):
    C, T = np.float64(q[:3]), np.float64(q[3:6]); f = T - C; f /= np.linalg.norm(f); r = np.cross(f, [0, 0, 1]); r /= np.linalg.norm(r); u = np.cross(r, f); F = (H / 2) / math.tan(math.radians(q[6]) / 2)
    return lambda X, Y, Zz=0: (lambda d: (B / 2 + F * (d @ r) / (d @ f), H / 2 - F * (d @ u) / (d @ f)))(np.float64([X, Y, Zz]) - C)
def _homo(q):
    m = json.load(open(W + '/karte/grenze.json'))['mpp'] / 1.5; P = _proj(q); E = [(300, 160), (1500, 160), (1500, 900), (300, 900)]; w = [(-0.43 + (u - B / 2) * m, -5.85 - (v - H / 2) * m) for u, v in E]; return cv2.getPerspectiveTransform(np.float32(E), np.float32([P(*p) for p in w]))
def _boden():
    """the recognised plot in the middle of a wider photograph (the way down kept one), twice as wide and high"""
    if 'boden' not in _c:
        g = np.zeros((2 * H, 2 * B, 3), np.uint8); M = lambda q, z: np.float32([[q, 0, B - q * B / 2 + (z[0] - K.T['lon']) * 256 * 2 ** 20 / 360 * 1.5], [0, q, H - q * H / 2 - (z[1] - K.mer(K.T['lat'])) * 256 * 2 ** 20 / 360 * 1.5]])
        for j in range(K.N_FLUG - 1, 0, -1):
            z = K.ort(K.U[j])
            if z[2] < 18.93: break
        g = cv2.warpAffine(lies(W + f'/karte/flug_echt/{j:04d}.jpg'), M(2 ** (20 - z[2]), z), (2 * B, 2 * H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE); g = (g * 0.58).astype(np.float32)
        f = lies(W + '/karte/erkannt_flach.png').astype(np.float32); m = np.clip(np.minimum(np.minimum(xx / 90, (B - xx) / 90), np.minimum(yy / 90, (H - 74 - yy) / 70)), 0, 1)[..., None]; q = g[H // 2:H // 2 + H, B // 2:B // 2 + B]; q[:] = q * (1 - m) + f * m; _c['boden'] = np.clip(g, 0, 255).astype(np.uint8)
    return _c['boden']
AB, VON = 19, 55  # (the light starts on a beat; the first picture of the camera that is needed: what it does before is not to be seen)
def verwandlung(n, t, N):
    kam = json.load(open(D + 'd_kamera.json')); m = min(224, VON + n); flat = _boden(); H0, Hn = _homo(kam[VON]), _homo(kam[m])
    # the extra closeness the scene before ended with goes over into the camera's own way
    e = np.vstack([np.float64(json.load(open(W + '/karte/erkannt_naehe.json'))), [0, 0, 1]]); X = e @ np.linalg.inv(H0); s0 = math.sqrt(abs(np.linalg.det(X[:2, :2] / X[2, 2]))); p0 = X @ [B / 2, H / 2, 1]; p0 = p0[:2] / p0[2] - [B / 2, H / 2]
    k = 1 - weich(n / (AB + 48)); s = s0 ** k; T = np.float64([[s, 0, B / 2 * (1 - s) + p0[0] * k], [0, s, H / 2 * (1 - s) + p0[1] * k], [0, 0, 1]])
    if n > AB + 48: return look(lauf('d', m), 'tag')
    y = cv2.warpPerspective(flat, T @ Hn @ np.float64([[1, 0, -B / 2], [0, 1, -H / 2], [0, 0, 1]]), (B, H), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
    if n >= AB:
        g = look(lauf('d', m), 'tag'); d = cv2.imread(wo(f'd_m/{m:04d}.png'), cv2.IMREAD_UNCHANGED); d = cv2.resize(d[..., 0].astype(np.float32) / 255, (B, H), interpolation=cv2.INTER_LINEAR); g, d = (cv2.warpPerspective(q, T, (B, H), flags=cv2.INTER_CUBIC if q.ndim > 2 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for q in (g, d))
        k = np.clip((n - AB) / 46, 0, 1); y = welle(y, g, np.clip(d * 2.3, 0, 1), k ** 1.25, 0.12, 0.75) if k > 0 else y
    if n < 9: K.zahlen(y, 9.0, 1 - n / 9)
    return y


# ---- whole gardens ----
def menue(u):
    """the library and the bar above it, each with its shadow, so that no edge of the cut shows"""
    links = u[:, :600].copy(); r = np.ones((H, 600), np.float32); r[:88] = 0; r[88:104] = np.linspace(0, 1, 16)[:, None]; r[1058:] = 0; r[:, 505:560] *= np.linspace(1, 0, 55)[None]; r[:, 560:] = 0; links[..., 3] = (links[..., 3] * r).astype(np.uint8)
    oben = u[:122].copy(); r = np.ones((122, B), np.float32); r[90:122] = np.linspace(1, 0, 32)[:, None]; r[100:, :560] = 0; oben[..., 3] = (oben[..., 3] * r).astype(np.uint8); return links, oben
def wahl(n, t, N):
    """the library, one click, a garden"""
    t *= 4 / 3; k = np.clip((t - 1.58) / 2.3, 0, 1); k = k * k * (3 - 2 * k); y = ueber('w0a', 'w0b', max(34, n) if k > 0 else n, k, 'w0b', 'tag', 0.12, 0.3)
    if n < 9: y = cv2.addWeighted(look(lauf('d', min(224, VON + b(LANG['verwandlung']) + n)), 'tag'), 1 - n / 9, y, n / 9, 0)
    u = merk(W + '/ui/' + ('u1.png' if t < 1.55 else 'u2b.png'), cv2.IMREAD_UNCHANGED); u = cv2.cvtColor(u, cv2.COLOR_BGRA2RGBA); e, a = aus((t - 0.12) / 0.5), weich((t - 3.75) / 0.6)
    if e > 0 and a < 1: links, oben = menue(u); y = lege(y, links, int(-600 * (1 - e) - 620 * a), 0, min(1, 3 * e)); y = lege(y, oben, 0, int(-110 * (1 - e) - 115 * a))
    if t < 4.2: p = weg([(0, 1290, 860), (0.35, 1260, 850), (1.18, 168, 612), (2.05, 168, 612), (2.9, 760, 760)], t); maus(y, *p, druck=(t - 1.42) / 0.45 if t > 1.42 else None, k=weich(t / 0.25) * (1 - weich((t - 3.6) / 0.4)))
    return schild(y, 'Naturgarten', (t - 4.1) / 0.45) if t > 4.1 else y
OBEN = 1.0  # (seconds a garden is seen from above; then one stands in it)
def garten(lauf_, titel, ersatz, ab, w):
    def f(n, t, N):
        if t < OBEN: k = np.clip((t + 0.05) / 0.92, 0, 1); y = ueber(w + 'a', w + 'b', n, k * (2 - k) * 0.5 + 0.5 * k, w + 'b', 'tag', 0.13, 0.3)
        else: y = look(lauf(lauf_, n - b(OBEN) + ab, ersatz), 'tag')
        return schild(y, titel, (t - 0.3) / 0.3)
    return f
def schreber(n, t, N):
    """the same on an allotment: today, then planned"""
    k = np.clip((t - 0.5) / 1.5, 0, 1); k = k * k * (3 - 2 * k); return schild(ueber('qa', 'qb', n, k, 'qb', 'tag', 0.13, 0.3, 30.0), 'Schrebergarten, 300 m²', (t - 0.3) / 0.35)


# ---- through it on foot, and what one does there ----
def gehen(n, t, N): return look(lauf('f1', min(144, n + 36), ('bauerngarten', 'tag_00'), 145), 'tag')
def einfach(name, licht, ab=0, ersatz=None, wort=None):
    return lambda n, t, N: (lambda y: schild(y, wort, (t - 0.15) / 0.3) if wort else y)(look(lauf(name, n + ab, ersatz), licht))
def mit_zeiger(name, ab, ersatz, schnell=1.0):
    """something is taken hold of: the pointer is where the thing is"""
    def f(n, t, N):
        m = ab + int(round(n * schnell)); y = look(lauf(name, m, ersatz), 'tag'); q = wo(f'{name}_punkt.json')
        if os.path.exists(q): P = json.load(open(q)); p = P[min(len(P) - 1, m)]; maus(y, p[0] * B, p[1] * H, druck=(t - 0.12) / 0.5 if t > 0.12 else None)
        return y
    return f


# ---- a picture somebody liked ----
def idee(n, t, N):
    """the picture is taken into the window of ideas, recognised, and lies in the garden"""
    t = float(np.interp(t, [0, 2.4, 3.5, 3.9, 4.85, 5.25], [0, 1.5, 2.95, 3.5, 5.05, 5.5])); s = 1.04 + 0.02 * weich(n / N); y = look(stand('naturgarten_600', s), 'tag'); y = cv2.addWeighted(y, 0.62, cv2.GaussianBlur(y, (0, 0), 14), 0.38, 0); y = (y * 0.86).astype(np.uint8); u = cv2.cvtColor(merk(W + '/ui/u4b.png', cv2.IMREAD_UNCHANGED), cv2.COLOR_BGRA2RGBA); v = cv2.cvtColor(merk(W + '/ui/u7.png', cv2.IMREAD_UNCHANGED), cv2.COLOR_BGRA2RGBA)
    e = aus((t - 1.05) / 0.5); da = t >= 3.35; pin = merk(W + '/ui/ecke-haengematte-tag.webp')
    if e > 0 and not da: y = lege(y, u[91:1062, 1330:1920], 1330 + int(600 * (1 - e)), 91)
    if da: y = lege(y, u[91:1062, 1330:1920], 1330, 91, 1 - weich((t - 3.35) / 0.3)); y = lege(y, v[91:1080, 1330:1920], 1330, 91, weich((t - 3.35) / 0.3))
    k = weich((t - 1.55) / 1.4); w = 1010 + (506 - 1010) * k; h = w * 0.6; cx, cy = 610 + (1623 - 610) * k, 500 + (346 - 500) * k - 70 * math.sin(math.pi * k)
    a = aus(t / 0.45) * (1 - weich((t - 3.3) / 0.25))
    if a > 0:
        w2, h2 = int(w * (0.94 + 0.06 * aus(t / 0.45))), int(h * (0.94 + 0.06 * aus(t / 0.45))); q = cv2.resize(pin, (w2, h2), interpolation=cv2.INTER_AREA if w2 < pin.shape[1] else cv2.INTER_CUBIC); r = 26; m = np.zeros((h2 + 120, w2 + 120), np.uint8); cv2.rectangle(m, (60 + r, 60), (60 + w2 - r, 60 + h2), 255, -1); cv2.rectangle(m, (60, 60 + r), (60 + w2, 60 + h2 - r), 255, -1)
        for X in (60 + r, 60 + w2 - r):
            for Y in (60 + r, 60 + h2 - r): cv2.circle(m, (X, Y), r, 255, -1, cv2.LINE_AA)
        o = np.zeros((*m.shape, 4), np.uint8); sch = cv2.GaussianBlur(m, (0, 0), 16); o[..., 3] = (sch * 0.5).astype(np.uint8); y = lege(y, o, cx - w2 / 2 - 60, cy - h2 / 2 - 46, a); o = np.zeros((h2, w2, 4), np.uint8); o[..., :3] = q[..., ::-1]; o[..., 3] = m[60:60 + h2, 60:60 + w2]; y = lege(y, o, cx - w2 / 2, cy - h2 / 2, a)
    p = weg([(0, 1180, 900), (0.8, 1150, 880), (1.4, 720, 620), (1.55, 720, 620)], t) if t < 1.55 else (cx + 110 * (w / 1010), cy + 120 * (w / 1010)) if t < 2.95 else weg([(2.95, cx + 55, cy + 60), (3.9, 1700, 760), (4.7, 1640, 1000), (5.6, 1640, 1000)], t)
    if da: zoom = 1 + 0.12 * weich((t - 3.4) / 1.6); y = naeher(y, zoom, 1.0, 0.75); p = ((p[0] - B) * zoom + B, (p[1] - 0.75 * H) * zoom + 0.75 * H)
    dr = (t - 1.5) / 0.45 if t < 2.4 else (t - 5.05) / 0.45
    return maus(y, *p, druck=dr if dr >= 0 else None, k=weich(t / 0.3))


# ---- the years ----
JAHR = [(0.0, 'jahr_00'), (2.35, 'jahr_01'), (3.9, 'jahr_02'), (6.0, 'jahr_03'), (7.5, 'jahr_04'), (7.95, 'jahr_05'), (8.4, 'jahr_06'), (8.8, 'jahr_07'), (9.15, 'jahr_08'), (9.45, 'jahr_09'), (9.7, 'jahr_10'), (9.95, 'jahr_11')]
FLECK = np.clip(0.5 + 0.13 * (lambda v: v / v.std())(cv2.resize(cv2.GaussianBlur(np.random.default_rng(3).normal(size=(H // 8, B // 8)).astype(np.float32), (0, 0), 9), (B, H), interpolation=cv2.INTER_CUBIC)) + 0.34 * (yy / H - 0.5), 0, 1)  # (a season comes softly, from above)
def jahre(n, t, N):
    n, t, N = n + b(2.0), t + 2.0, b(12)  # (the scene is drawn from its first summer on; the film comes in when the summer ends)
    s = 1.02 + 0.075 * weich(n / N); i = max(j for j, q in enumerate(JAHR) if q[0] <= t + 1e-6); a, nm = JAHR[i]; d = 1.0 if i < 4 else 0.42 if i < 5 else 0.3; k = (t - a) / d if i else 1; L = lambda q: ('winter' if q == 'jahr_02' else 'tag'); echt = da(('ja', n)) and (k >= 1 or da(('jb', n)))
    if echt and k >= 1: y = look(lauf('ja', n), L(nm))
    elif echt: v, y = look(lauf('ja', n), L(JAHR[i - 1][1])), look(lauf('jb', n), L(nm)); y = welle(v, y, FLECK, weich(k), 0.55, 0.0) if i < 4 else cv2.addWeighted(v, 1 - weich(k), y, weich(k), 0)
    else:
        y = look(stand(nm, s, 0.56, 0.55), L(nm))
        if k < 1: v = look(stand(JAHR[i - 1][1], s, 0.56, 0.55), L(JAHR[i - 1][1])); y = welle(v, y, flach(fern('naturgarten_600'), s, 0.56, 0.55), weich(k), 0.25, 0.12) if i < 5 else cv2.addWeighted(v, 1 - weich(k), y, weich(k), 0)
    if 3.9 < t < 6.6: schnee(y, t, weich((t - 4.1) / 0.6) * (1 - weich((t - 5.9) / 0.7)))
    # the seasons, then the years, in one line
    w = 'Herbst' if t < 4.2 else 'Winter' if t < 6.3 else 'Frühling' if t < 7.7 else None
    if w: a = {'Herbst': 2.6, 'Winter': 4.2, 'Frühling': 6.3}[w]; schild(y, w, (t - a) / 0.35)
    else: j = [1, 2, 3, 4, 5, 6, 8, 10][max(0, i - 4)]; schild(y, f'{j} Jahr' + ('' if j == 1 else 'e'), (t - 7.7) / 0.3)
    return y
_f = np.random.default_rng(5); FL = np.stack([_f.uniform(0, 1, 420), _f.uniform(0, 1, 420), _f.uniform(0.35, 1, 420), _f.uniform(0, 6.3, 420)], 1)
def schnee(y, t, k):
    if k <= 0: return y
    l = np.zeros((H, B), np.uint8)
    for x, z, q, p in FL: X = (x + 0.018 * math.sin(t * 1.3 + p) + 0.02 * t * q) % 1 * B; Y = (z + t * (0.10 + 0.16 * q)) % 1 * H; cv2.circle(l, (int(X * 8), int(Y * 8)), int((1.2 + 3.4 * q * q) * 8), int(110 + 145 * q), -1, cv2.LINE_AA, 3)
    a = cv2.GaussianBlur(l, (0, 0), 1.1).astype(np.float32)[..., None] / 255 * k * 0.85; y[:] = np.clip(y * (1 - a) + 255 * a, 0, 255).astype(np.uint8); return y


RG = np.stack([_f.uniform(0, 1, 420), _f.uniform(0, 1, 420), _f.uniform(0.25, 1, 420)], 1)
def regnen(n, t, N):
    y = look(lauf('h5', n + 16, ('regengarten', 'tag_00')), 'regen'); l = np.zeros((H, B), np.uint8)
    for x, z, q in RG:
        v = 1.5 + 1.9 * q; Y = ((z + t * v) % 1.12 - 0.06) * H; X = ((x + 0.12 * t * v) % 1.06 - 0.03) * B; L = 26 + 66 * q * q; cv2.line(l, (int(X * 8), int(Y * 8)), (int((X - 0.16 * L) * 8), int((Y - L) * 8)), int(34 + 92 * q * q), 1 if q < 0.8 else 2, cv2.LINE_AA, 3)
    a = cv2.GaussianBlur(l, (0, 0), 0.8).astype(np.float32)[..., None] / 255 * min(1, t / 0.2 + 0.5); return schild(np.clip(y * (1 - a) + np.float32([238, 232, 226]) * a, 0, 255).astype(np.uint8), 'Regenwasser', (t - 0.15) / 0.3)


# ---- what it bears, what it costs, the plan ----
def kosten(n, t, N):
    s = 1.05 + 0.02 * t; y = look(stand('naturgarten_600', s), 'tag'); y = (cv2.GaussianBlur(y, (0, 0), 10) * 0.8).astype(np.uint8); u = cv2.cvtColor(merk(W + '/ui/u3b.png', cv2.IMREAD_UNCHANGED), cv2.COLOR_BGRA2RGBA); e = aus(t / 0.42); q = u[93:1062, 1235:1915]; z = 1.30 + 0.04 * t; q = cv2.resize(q, None, fx=z, fy=z, interpolation=cv2.INTER_CUBIC)
    return lege(y, q, B / 2 - q.shape[1] / 2 + 420 * (1 - e), 58 - 22 * t, min(1, 2.5 * e))
def plan(n, t, N):
    """the sheets come out of the printer"""
    p = merk(W + '/ui/papier.png'); y = look(stand('naturgarten_600', 1.08), 'tag'); y = (cv2.GaussianBlur(y, (0, 0), 16) * 0.62).astype(np.uint8); L = [(380 + 0, 96), (380, 1826), (380, 3555), (380, 5284)]
    for j, (X, Y) in reversed(list(enumerate(L[:4]))):
        q = p[Y:Y + 1684, X:X + 1191]
        if q.shape[0] < 1684: continue
        k = aus((t - 0.13 * j) / 0.55)
        if k <= 0: continue
        z = 0.60 - 0.012 * j; q = cv2.resize(q, None, fx=z, fy=z, interpolation=cv2.INTER_AREA); h, w = q.shape[:2]; g = [-2.2, 3.0, -6.0, 7.5][j] * (0.4 + 0.6 * k); M = cv2.getRotationMatrix2D((w / 2, h / 2), g, 1); M[:, 2] += [260, 160]; o = np.zeros((h + 320, w + 520, 4), np.uint8); r = cv2.warpAffine(q, M, (w + 520, h + 320), flags=cv2.INTER_LINEAR); m = cv2.warpAffine(np.full((h, w), 255, np.uint8), M, (w + 520, h + 320), flags=cv2.INTER_LINEAR); sch = cv2.GaussianBlur(m, (0, 0), 18)
        x0 = B / 2 - w / 2 - 260 + [-250, 330, -560, 700][j] * k; y0 = 40 - 160 + 900 * (1 - k) + [0, 20, 60, 70][j] - 22 * t; o[..., 3] = (sch * 0.45).astype(np.uint8); y = lege(y, o, x0 + 4, y0 + 16); o = np.zeros_like(o); o[..., :3] = r[..., ::-1]; o[..., 3] = m; y = lege(y, o, x0, y0)
    return y


# ---- out on the lawn, with pegs and string (the pictures of the short film „Wozu Pflöcke?“, tools/film/szenen/pflock.js) ----
P4 = os.environ.get('PFLOCK', '/tmp/film/p4/film_produkt') + '/'
def pflock(n, t, N):
    """a peg goes in; then what was staked out grows into its lines"""
    if t < 1.5: return look(scharf(groesse(cv2.imread(f'{P4}p4/{min(60, n + 8):04d}.jpg'))), 'tag')
    u = t - 1.5; m = 20 + int(round(u * FPS)); k = np.clip((u - 0.25) / 1.45, 0, 1); k = 0.35 * k * k * (3 - 2 * k) + 0.65 * k; a = scharf(groesse(cv2.imread(f'{P4}p8a/{m:04d}.jpg')))
    if k <= 0: return look(a, 'tag')
    q = scharf(groesse(cv2.imread(f'{P4}p8b/{m:04d}.jpg')))
    if k >= 1: return look(q, 'tag')
    d = cv2.imread(f'{P4}p8b_m/{m:04d}.png', cv2.IMREAD_UNCHANGED); d = cv2.resize((d[..., 0] if d.ndim > 2 else d).astype(np.float32) / 255 * 60, (B, H), interpolation=cv2.INTER_AREA); d = np.minimum(cv2.GaussianBlur(d, (0, 0), 4), 20); return look(welle(a, q, np.clip((d + RAU * np.clip(d / 12, 0.08, 0.38)) / 15.5, 0, 1), k, 0.10, 0.2), 'tag')


# ---- the evening ----
TEILE_M1 = [(0, 29), (22, 59), (52, 88), (81, 117)]  # (drawn on four machines, the guests a little different on each: the parts go over into each other)
def freunde(n, t, N):
    """friends round the fire"""
    L = [i for i, (a, e) in enumerate(TEILE_M1) if a <= n <= e]; B_ = [lies(f'{D2}m1_{i}/{n:04d}.jpg') for i in L]; y = B_[0]
    if len(L) > 1: a, e = TEILE_M1[L[1]][0], TEILE_M1[L[0]][1]; y = cv2.addWeighted(B_[0], 1 - weich((n - a + 0.5) / (e - a + 1)), B_[1], weich((n - a + 0.5) / (e - a + 1)), 0)
    return look(scharf(y, 0.2), 'daemmer')
def schluss(n, t, N):
    """up into the evening sky; the name, and where it is to be found"""
    k = min(159, n); y = lauf('l3', k, ('abendgarten', 'abend_10'), 160); s = 1 + 0.03 * weich(max(0, t - 5.0) / 3.4); y = naeher(y, s, 0.5, 0.75) if s > 1 else y; y = look(y, ('daemmer', 'nacht', 0.35 * weich(t / 6)))
    q = weich((t - 0.3) / 1.0) * 0.42; y = (y * (1 - q * np.clip(1.15 - np.abs(yy / H - 0.34) * 1.5, 0, 1)[..., None])).astype(np.uint8); e = weich((t - 0.75) / 0.6)
    if e > 0:
        w = worte('Plotanica', 190, schatten=0.5); lege(y, w, B / 2 - w.shape[1] / 2, 218 - 12 * (1 - aus((t - 0.75) / 0.8)), e); w = worte('plotanica.de', 64, schatten=0.5); lege(y, w, B / 2 - w.shape[1] / 2, 462, weich((t - 2.3) / 0.6))
        for i, q in enumerate(NENNUNG): w = worte(q, 25, schatten=0.7); lege(y, w, B / 2 - w.shape[1] / 2, H - 166 + 36 * i - 32, 0.88 * weich((t - 3.0) / 0.6))
    if N - n <= 20: y = (y * (1 - weich(1 - (N - n - 1) / 20))).astype(np.uint8)
    return y
NENNUNG = ('Alle Gärten sind im Planer entstanden. Luftbild und Flurkarte: Bayerische Vermessungsverwaltung, www.geodaten.bayern.de, CC BY 4.0', 'Karte: © GeoBasis-DE / BKG 2026, CC BY 4.0 · Musik: „Felicity“ von Scott Buckley, CC BY 4.0, www.scottbuckley.com.au', 'Stimme: elevenlabs.io')


WIE = dict(anfang=anfang, a2=a2, a1=a1, adresse='adresse', flug='flug', erkannt='erkannt', verwandlung=verwandlung, wahl=wahl, rosen=garten('b_rosen', 'Rosengarten', ('rosengarten', 'tag_00'), 7, 'w1'), meer=garten('b_mittelmeer', 'Mittelmeergarten', ('mediterran', 'tag_00'), 17, 'w2'),
    kinder=garten('b_kinder', 'Familiengarten', ('familiengarten', 'tag_00'), 17, 'w3'), wasser=garten('b_wasser', 'Wassergarten', ('wassergarten', 'tag_00'), 6, 'w4'), schreber=schreber, gehen=gehen, biene=einfach('f2', 'tag', 22, ('naturgarten', 'tag_01')),
    baum=mit_zeiger('g1', 6, ('naturgarten', 'tag_11')), weg=mit_zeiger('g2', 6, ('naturgarten', 'tag_11'), 4 / 3), feuer=einfach('l2', 'daemmer', 12, ('abendgarten', 'abend_00')), idee=idee, haengematte=einfach('i1', 'tag', 0, ('haengematte', 'tag_00')), laube=einfach('h1', 'tag', 8, ('gartenzimmer', 'tag_00')),
    glas=einfach('h3', 'tag', 1, ('selbstversorger', 'tag_00')), regen=regnen, sonne=einfach('h6', 'tag', 12, ('rosengarten', 'tag_10'), 'Strom aus der Sonne'), tag=einfach('s1', 'tag', 0, ('naturgarten', 'tag_00')), jahre=jahre, ernte=einfach('k1', 'tag', 20, ('selbstversorger', 'tag_10')), kosten=kosten, plan=plan,
    pflock=pflock, freunde=freunde, schluss=schluss)
PLAN = [(name, BEGINN[name], BEGINN[name] + lang, WIE[name]) for name, lang in SCHNITT]  # name, from, to (seconds of the film), how


def mache(nr, name, von, bis, was):
    ziel = f'{Z}/{nr:02d}_{name}.mp4'; N = b(bis) - b(von); f = Datei(ziel)
    if was == 'adresse': json.dump(K.adresse(f, N / FPS), open(W + '/szenen/tasten.json', 'w'))
    elif was == 'flug': K.flug(f, N / FPS)
    elif was == 'erkannt': K.erkannt(f, N / FPS)
    else:
        for n in range(N): f.bild(was(n, n / FPS, N))
    m = f.zu(); assert m == N, (name, m, N); return N


if __name__ == '__main__':
    nur = sys.argv[3] if len(sys.argv) > 3 else 'alles'; nur = [p[0] for p in PLAN] if nur == 'alles' else nur.split(','); import time
    for nr, p in enumerate(PLAN):
        if p[0] in nur: t0 = time.time(); N = mache(nr, *p); print(f'{nr:02d} {p[0]:12s} {p[1]:7.2f} … {p[2]:6.2f}  {N:4d} pictures  {time.time() - t0:5.1f} s', flush=True)
    L = [f'{Z}/{nr:02d}_{p[0]}.mp4' for nr, p in enumerate(PLAN)]
    if (len(sys.argv) < 4 or sys.argv[3] in ('alles', 'fuegen')) and all(map(os.path.exists, L)):  # (two at a time cut scenes; one joins them)
        open(Z + '/liste.txt', 'w').write(''.join(f"file '{os.path.abspath(q)}'\n" for q in L)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', Z + '/liste.txt', '-c', 'copy', '-movflags', '+faststart', Z + '/bild.teil.mp4'], check=True); os.replace(Z + '/bild.teil.mp4', Z + '/bild.mp4'); print('joined', Z + '/bild.mp4')
    print('still standing in:', ', '.join(fehlt) or 'nothing'); print('in full size:', ' '.join(k for k in BRAUCHT if ganz(k)))
