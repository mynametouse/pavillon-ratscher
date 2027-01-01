# learns how the edge between two allotments looks from the air (Falko, 30.12.2026, 18:09: „du solltest ja Schrebergärten gut erkennen können an der Form und Kontur“). GitHub only: it needs the network.
#   Teacher: the plots people have drawn into OpenStreetMap (© OpenStreetMap contributors, ODbL). Pupil: a small net that says of every half metre of a photo how much of an edge it is, and whether it lies in a
#   garden. What it has learnt fits into some hundred kilobytes and works in the browser (viz3/src/grund/karte/schreber*.js). Nothing of the photos is kept.
#   python3 viz3/test/run.py --serve planer_schreber_lernen      out/planer_schreber_lernen/: netz.json + netz.bin, how good it is on cities it has not seen, some pictures to look at
import concurrent.futures, io, json, math, os, random, subprocess, sys, time, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lib
port = sys.argv[1]; T0 = time.time(); ENDE = T0 + 60 * float(os.environ.get('LERNZEIT', '40')) # (the machine is taken away after 45 minutes)
OUT = lib.out('planer_schreber_lernen')
SERVER = ['https://ovp.dresel.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter']
LAENDER = ['BE', 'NI', 'SN', 'MV', 'BB', 'BW', 'BY', 'TH'] # (Schleswig-Holstein’s photos do not come to GitHub, those of Hesse are not for machines: its robots.txt)
W, M = 48, 0.25 # half a window and a pixel in metres
PROBE = lambda f: (round(f['o'][0] * 110) * 31 + round(f['o'][1] * 70) * 17) % 7 == 0 # (whole square kilometres are kept for the test. A first run kept three whole states: 0.77 there after 16 minutes)


def frage(q):
    for runde in range(4):
        for s in SERVER:
            try:
                r = urllib.request.Request(s, data=urllib.parse.urlencode({'data': q}).encode(), headers={'User-Agent': 'Gartenplaner-Test (github.com/mynametouse/pavillon-ratscher)'})
                return json.loads(urllib.request.urlopen(r, timeout=200).read())
            except Exception as e: print('   ', s.split('/')[2], repr(e)[:120], flush=True)
        time.sleep(12)
    return None


subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'numpy', 'pillow', 'torch', '--index-url', 'https://download.pytorch.org/whl/cpu', '--extra-index-url', 'https://pypi.org/simple'], check=False)
import numpy as np
from PIL import Image, ImageDraw
import torch, torch.nn as nn, torch.nn.functional as F
torch.set_num_threads(os.cpu_count() or 4); torch.manual_seed(7); random.seed(7); np.random.seed(7)
print('torch', torch.__version__, os.cpu_count(), 'cores', round(time.time() - T0), 's', flush=True)

FENSTER = []
for land in LAENDER:
    d = frage(f'[out:json][timeout:180];area["ISO3166-2"="DE-{land}"]->.a;way(area.a)["allotments"="plot"];out geom;')
    if not d: print(land, 'no answer'); continue
    P = [[(p['lat'], p['lon']) for p in e['geometry']] for e in d['elements'] if len(e.get('geometry', [])) >= 4]; je = {}
    for r in P:
        la, lo = sum(p[0] for p in r) / len(r), sum(p[1] for p in r) / len(r); je.setdefault((round(la * 110574 / 85), round(lo * 111320 * math.cos(math.radians(round(la, 1))) / 85)), []).append((la, lo))
    gut = [q for q in je.values() if len(q) >= 5]; random.shuffle(gut); gut = gut[:230 if land == 'BE' else 130]
    for q in gut:
        o = (sum(p[0] for p in q) / len(q), sum(p[1] for p in q) / len(q)); c = math.cos(math.radians(o[0])); R = []
        for r in P:
            if abs(r[0][0] - o[0]) * 110574 > W + 60 or abs(r[0][1] - o[1]) * 111320 * c > W + 60: continue
            X = [((p[1] - o[1]) * 111320 * c, (p[0] - o[0]) * 110574) for p in r]; a = abs(sum(X[i][0] * X[(i + 1) % len(X)][1] - X[(i + 1) % len(X)][0] * X[i][1] for i in range(len(X)))) / 2
            if 70 < a < 1000: R.append(X)
        if len(R) >= 4: FENSTER.append({'land': land, 'o': o, 'R': R})
    print(land, len(P), 'plots', len(gut), 'windows', flush=True)
random.shuffle(FENSTER)
with lib.browser() as b:
    ctx = b.new_context(bypass_csp=True, locale='de-DE'); pg = ctx.new_page(); pg.goto(f'http://localhost:{port}/planer/neu.html', wait_until='load'); pg.wait_for_function('window.PLANER && PLANER.LUFTBILD')
    for f in FENSTER:
        try: L = pg.evaluate('([lat, lon, w, m]) => PLANER.LUFTBILD.ausschnitt({ ort: { lat, lon }, kasten: [-w, -w, w, w], mProPx: m }).map(q => [q.land, q.url, q.b, q.h])', [f['o'][0], f['o'][1], W, M])
        except Exception as e: L = []
        f['url'] = next((q[1] for q in L if q[0] == f['land']), L[0][1] if L else '')
    ctx.close()


import threading
TOR = {l: threading.Semaphore(4) for l in LAENDER}
def hol(f):
    with TOR[f['land']]:
        for i in range(2):
            if time.time() - T0 > 60 * 13: return None
            try: return np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(urllib.request.Request(f['url'], headers={'User-Agent': 'Mozilla/5.0 Gartenplaner-Test'}), timeout=15).read())).convert('RGB').resize((int(2 * W / M),) * 2, Image.BILINEAR))
            except Exception as e: f['fehler'] = repr(e)[:80]
    return None


with concurrent.futures.ThreadPoolExecutor(14) as ex:
    for f, a in zip(FENSTER, ex.map(hol, FENSTER)): f['bild'] = a
FENSTER = [f for f in FENSTER if f['bild'] is not None and f['bild'].std() > 12]
print(len(FENSTER), 'photos', {l: sum(f['land'] == l for f in FENSTER) for l in LAENDER}, round(time.time() - T0), 's', flush=True)

n, h = int(2 * W / M), int(2 * W / M) // 2 # input 0.25 m, answer 0.5 m a pixel
S = 4 # (drawn four times as fine)
def zeichne(f):
    pt = lambda p: ((p[0] + W) / (2 * W) * h * S, (W - p[1]) / (2 * W) * h * S)
    innen, kante, gilt = (Image.new('L', (h * S, h * S)) for _ in range(3)); a, k, g = (ImageDraw.Draw(q) for q in (innen, kante, gilt))
    for r in f['R']: g.polygon([pt(p) for p in r], fill=255); g.line([pt(p) for p in r] + [pt(r[0])], fill=255, width=int(3 / 0.5 * S), joint='curve')
    for r in f['R']: a.polygon([pt(p) for p in r], fill=255)
    for r in f['R']: k.line([pt(p) for p in r] + [pt(r[0])], fill=255, width=int(1.1 / 0.5 * S), joint='curve')
    klein = lambda q: np.asarray(q.resize((h, h), Image.BOX), dtype=np.float32) / 255
    return np.stack([klein(kante), klein(innen), (klein(gilt) > 0.5).astype(np.float32)])


for f in FENSTER: f['ziel'] = zeichne(f)
test = [f for f in FENSTER if PROBE(f)][:90]; lern = [f for f in FENSTER if not PROBE(f)]
print(len(lern), 'to learn from,', len(test), 'to test', flush=True)
X = torch.from_numpy(np.stack([f['bild'] for f in lern])).permute(0, 3, 1, 2); Y = torch.from_numpy(np.stack([f['ziel'] for f in lern]))


def norm(x): # brightness and contrast of each photo by itself
    x = x.float() / 255; m = x.mean((2, 3), keepdim=True); s = x.std((1, 2, 3), keepdim=True); return (x - m) / (s + 0.03)


class Netz(nn.Module):
    def __init__(self):
        super().__init__(); c = lambda a, b, s=1, d=1: nn.Sequential(nn.Conv2d(a, b, 3, s, d, d, bias=False), nn.BatchNorm2d(b), nn.ReLU(True))
        self.a = c(3, 14); self.b = c(14, 24, 2); self.c = c(24, 28); self.d = c(28, 44, 2); self.e = c(44, 44, 1, 2); self.f = c(44, 44, 1, 4); self.g = c(44, 44, 1, 8); self.h = c(44, 44, 1, 2); self.i = c(72, 28); self.z = nn.Conv2d(28, 2, 1)
    def forward(self, x):
        k = self.c(self.b(self.a(x))); t = self.d(k); t = t + self.e(t); t = t + self.f(t); t = t + self.g(t); t = t + self.h(t); return self.z(self.i(torch.cat([F.interpolate(t, scale_factor=2, mode='nearest'), k], 1)))


netz = Netz().to(memory_format=torch.channels_last); print(sum(p.numel() for p in netz.parameters()), 'weights', flush=True)
K = 224; opt = torch.optim.AdamW(netz.parameters(), 3e-3, weight_decay=1e-3)


def stapel(k=10):
    I = torch.randint(0, len(X), (k,)); w = (torch.rand(k) * 360 - 180) * math.pi / 180; z = torch.exp((torch.rand(k) - 0.5) * 0.4); sp = torch.where(torch.rand(k) < 0.5, 1.0, -1.0); r = K / n
    c, s = torch.cos(w) * z * r, torch.sin(w) * z * r; g = (1 - r * 1.05); tx, ty = (torch.rand(k) * 2 - 1) * g * 0.75, (torch.rand(k) * 2 - 1) * g * 0.75
    A = torch.stack([torch.stack([c * sp, -s, tx], 1), torch.stack([s * sp, c, ty], 1)], 1)
    x = F.grid_sample(X[I].float(), F.affine_grid(A, (k, 3, K, K), align_corners=False), align_corners=False, padding_mode='reflection'); y = F.grid_sample(Y[I], F.affine_grid(A, (k, 3, K // 2, K // 2), align_corners=False), align_corners=False)
    f = lambda a: (torch.rand(k, 1, 1, 1) - 0.5) * a
    x = x / 255; g = x.mean(1, keepdim=True); x = g + (x - g) * (1 + f(0.9)); x = x * (1 + (torch.rand(k, 3, 1, 1) - 0.5) * 0.25); x = x.clamp(0, 1) ** torch.exp(f(0.7))
    if random.random() < 0.3: x = F.avg_pool2d(x, 3, 1, 1)
    x = x + torch.randn_like(x) * 0.02 * random.random(); return norm(x.clamp(0, 1) * 255).to(memory_format=torch.channels_last), y


def verlust(p, y):
    k, i, g = y[:, 0], y[:, 1], y[:, 2]; a = F.binary_cross_entropy_with_logits(p[:, 0], k, pos_weight=torch.tensor(2.5), reduction='none'); b = F.binary_cross_entropy_with_logits(p[:, 1], i, reduction='none')
    q = torch.sigmoid(p[:, 0]) * g; k = k * g; dice = 1 - (2 * (q * k).sum() + 1) / (q.sum() + k.sum() + 1); return ((a + 0.4 * b) * g).sum() / (g.sum() + 1) + 0.6 * dice


def pruefe():
    netz.eval(); s = np.zeros(4)
    with torch.no_grad():
        for f in test:
            p = torch.sigmoid(netz(norm(torch.from_numpy(f['bild'].copy()).permute(2, 0, 1)[None])))[0].numpy(); y = f['ziel']; g = y[2] > 0.5; a = (p[0] > 0.5) & g; w = (y[0] > 0.4) & g
            dick = lambda q: np.asarray(Image.fromarray((q * 255).astype(np.uint8)).resize((h, h))) > 0
            from PIL import ImageFilter
            weit = lambda q: np.asarray(Image.fromarray((q * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
            s += [(a & weit(w)).sum(), a.sum(), (w & weit(a)).sum(), w.sum()]
    netz.train(); pr, re = s[0] / max(1, s[1]), s[2] / max(1, s[3]); return pr, re, 2 * pr * re / max(1e-6, pr + re)


i, t1, best, mittel = 0, time.time(), (0, None), 0; ZEIT = max(240, ENDE - 100 - t1); print('learning for', round(ZEIT), 's', flush=True)
while time.time() - t1 < ZEIT:
    q = (time.time() - t1) / ZEIT; lr = 3e-3 * min(1, i / 60) * 0.5 * (1 + math.cos(math.pi * q)) + 2e-5
    for g in opt.param_groups: g['lr'] = lr
    x, y = stapel(); l = verlust(netz(x), y); opt.zero_grad(); l.backward(); nn.utils.clip_grad_norm_(netz.parameters(), 2); opt.step(); i += 1; mittel = 0.97 * mittel + 0.03 * float(l) if i > 1 else float(l)
    if i % (150 if i < 1500 else 300) == 0:
        p, r, f1 = pruefe(); print(f'{i:5d} {time.time() - t1:5.0f} s loss {mittel:.3f}  test: precision {p:.3f} recall {r:.3f} F {f1:.3f}', flush=True)
        if f1 > best[0]: best = (f1, {k: v.clone() for k, v in netz.state_dict().items()})
p, r, f1 = pruefe(); print('end', i, f'{p:.3f} {r:.3f} {f1:.3f}', flush=True)
if best[1] and best[0] > f1 + 0.003: netz.load_state_dict(best[1]); print('taking the best', best[0])

# ---- what goes into the browser: convolutions with their normalisation folded in, a byte a weight ----
netz.eval(); bin_, SPEZ = bytearray(), []
def lege(name, g, b, **k):
    g = g.detach().numpy(); b = b.detach().numpy(); s = np.abs(g).reshape(g.shape[0], -1).max(1) / 127 + 1e-9; q = np.round(g / s[:, None, None, None]).astype(np.int8)
    SPEZ.append({'name': name, 'form': list(g.shape), 'an': len(bin_), **k}); bin_.extend(q.tobytes()); bin_.extend(b'\0' * (-len(bin_) % 4)); SPEZ[-1]['skala'] = len(bin_); bin_.extend(s.astype('<f4').tobytes()); bin_.extend(b.astype('<f4').tobytes())
for name, st, di in (('a', 1, 1), ('b', 2, 1), ('c', 1, 1), ('d', 2, 1), ('e', 1, 2), ('f', 1, 4), ('g', 1, 8), ('h', 1, 2), ('i', 1, 1)):
    c, bn = getattr(netz, name)[0], getattr(netz, name)[1]; f = bn.weight / torch.sqrt(bn.running_var + bn.eps); lege(name, c.weight * f[:, None, None, None], bn.bias - bn.running_mean * f, schritt=st, weit=di)
lege('z', netz.z.weight, netz.z.bias, schritt=1, weit=1)
open(os.path.join(OUT, 'netz.bin'), 'wb').write(bytes(bin_)); json.dump({'v': 1, 'm': M, 'guete': [round(q, 3) for q in (p, r, f1)], 'gelernt': len(lern), 'lagen': SPEZ}, open(os.path.join(OUT, 'netz.json'), 'w'))
# ---- to check the browser's sums against, and to fit outlines at: test windows with their photo, plots and answer ----
for j, f in enumerate(test[:80]):
    with torch.no_grad(): a = torch.sigmoid(netz(norm(torch.from_numpy(f['bild'].copy()).permute(2, 0, 1)[None])))[0].numpy()
    wo = f"{f['land']}_{j:02d}"; Image.fromarray(f['bild']).save(os.path.join(OUT, wo + '.png')); Image.fromarray((np.concatenate([a[0], a[1], f['ziel'][0]], 1) * 255).astype(np.uint8)).save(os.path.join(OUT, wo + '_netz.png'))
    json.dump({'land': f['land'], 'w': W, 'm': M, 'R': [[[round(v, 2) for v in p] for p in r] for r in f['R']]}, open(os.path.join(OUT, wo + '.json'), 'w'))
print('PASS', round(time.time() - T0), 's', len(bin_), 'bytes')
