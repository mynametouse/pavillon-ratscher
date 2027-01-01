# The net that reads an allotment from a photo, and its lessons (called by lernen.py). It looks at 72 m round a click, 288 × 288 pixels, and says of every half metre how much of a border it is, how much
# garden, how much roof of a hut, and how much of the one garden somebody has clicked into.
import json, math, os, random, time
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from PIL import Image, ImageDraw

W, K = 48, 288; H = K // 2; BF16 = os.path.exists('/proc/cpuinfo') and 'amx_bf16' in open('/proc/cpuinfo').read()  # (half the numbers where the processor multiplies them by itself, otherwise slower)
s = lambda *N: ['+'.join(N)]; T, U = ('p', 'e', 'f'), ('u', 'v', 'w', 'x')
# its build: name, maps out, kernel, step, gap, what it is fed ('+': the sum, what is smaller made larger; 'klick': rings round the click). The page reads it from the file of the weights
PLAN = [('a', 16, 3, 1, 1, ['bild']), ('b', 32, 3, 2, 1, ['a']), ('c', 32, 3, 1, 1, ['b']), ('d', 64, 3, 2, 1, ['c']), ('p', 64, 1, 1, 1, ['d', 'klick']), ('e', 64, 3, 1, 2, s('p')), ('f', 64, 3, 1, 4, s('p', 'e')),
        ('u', 128, 3, 2, 1, s(*T)), ('v', 128, 3, 1, 1, s('u')), ('w', 128, 3, 1, 2, s('u', 'v')), ('x', 128, 3, 1, 4, s('u', 'v', 'w')), ('q', 128, 3, 1, 1, s(*U)), ('y', 64, 1, 1, 1, s(*U, 'q')),
        ('g', 64, 3, 1, 1, s(*T, 'y')), ('h', 64, 3, 1, 2, s(*T, 'y', 'g')), ('j', 32, 1, 1, 1, s(*T, 'y', 'g', 'h') + ['c']), ('i', 32, 3, 1, 1, ['j']), ('z', 4, 1, 1, 1, ['i+j'])]

def norm(x): x = x.float() / 255; return (x - x.mean((2, 3), keepdim=True)) / (x.std((1, 2, 3), keepdim=True) + 0.03)
def ringe(v): y, x = torch.meshgrid(*[torch.arange(v) + 0.5 - v / 2] * 2, indexing='ij'); r = torch.hypot(x, y) * 72 / v; return torch.stack([torch.exp(-(r / 4) ** 2), torch.exp(-(r / 11) ** 2)])[None]
gross = lambda a, m: a if a.shape[-1] == m else F.interpolate(a, scale_factor=m // a.shape[-1], mode='nearest')
class Netz(nn.Module):
    def __init__(s):
        super().__init__(); k = {'bild': 3, 'klick': 2}
        for name, aus, kern, schritt, weit, von in PLAN:
            ein = sum(k[q.split('+')[0]] for q in von); k[name] = aus; c = nn.Conv2d(ein, aus, kern, schritt, weit * (kern // 2), weit, bias=name == 'z')
            setattr(s, name, c if name == 'z' else nn.Sequential(c, nn.BatchNorm2d(aus), nn.ReLU()))
        s.register_buffer('r', ringe(K // 4))
    def forward(s, x):
        M = {'bild': x}
        def summe(q): L = [M[n] for n in q.split('+')]; m = max(a.shape[-1] for a in L); return sum(gross(a, m) for a in L[1:]) + gross(L[0], m) if len(L) > 1 else L[0]
        for name, *_, von in PLAN:
            L = [None if q == 'klick' else summe(q) for q in von]; m = max(a.shape[-1] for a in L if a is not None); L = [s.r.expand(len(x), -1, -1, -1).to(x.dtype) if a is None else gross(a, m) for a in L]; M[name] = getattr(s, name)(torch.cat(L, 1) if len(L) > 1 else L[0])
        return M['z']

flaeche = lambda X: abs(sum(X[i][0] * X[(i + 1) % len(X)][1] - X[(i + 1) % len(X)][0] * X[i][1] for i in range(len(X)))) / 2
def mein(P):  # one garden in the half metre cells of the piece, drawn four times as fine
    q = Image.new('L', (H * 4, H * 4)); ImageDraw.Draw(q).polygon([(x * 4, y * 4) for x, y in P], fill=255); return torch.from_numpy(np.asarray(q.resize((H, H), Image.BOX), dtype=np.float32) / 255)
def gaerten(f, weit=30):  # the gardens of a window one may click into, with their middles
    L = []
    for r in f['R']:
        r = r[:-1] if math.dist(r[0], r[-1]) < 0.05 else r; c = [sum(p[j] for p in r) / len(r) for j in (0, 1)]
        if len(r) >= 3 and 90 < flaeche(r) < 900 and max(map(abs, c)) < weit and all(max(map(abs, p)) < W + 6 for p in r): L.append((r, c))
    return L

def dice(p, y, g): q = torch.sigmoid(p) * g; y = y * g; return 1 - (2 * (q * y).sum() + 1) / (q.sum() + y.sum() + 1)
RAND = nn.MaxPool2d(5, 1, 2)
def verlust(p, y, z):  # borders and insides where gardens are drawn, huts where they are known, the one garden everywhere, its rim five times as much
    p = p.float(); k, i, l, g, gl = y.unbind(1); b = lambda p, y, w=1.0: F.binary_cross_entropy_with_logits(p, y, pos_weight=torch.tensor(w), reduction='none')
    a = ((b(p[:, 0], k, 2.5) + 0.3 * b(p[:, 1], i)) * g).sum() / (g.sum() + 1) + 0.6 * dice(p[:, 0], k, g); c = (b(p[:, 2], l, 1.5) * gl).sum() / (gl.sum() + 1) * 1.5 + 0.5 * dice(p[:, 2], l, gl)
    r = RAND(z[:, None])[:, 0] + RAND(-z[:, None])[:, 0]; w = 1 + 4 * (r > 0.3).float(); q = torch.sigmoid(p[:, 3]); d = 1 - (2 * (q * z).sum((1, 2)) + 1) / (q.sum((1, 2)) + z.sum((1, 2)) + 1)
    e = (b(p[:, 3], z) * w).mean() * 3 + d.mean(); return a + 0.7 * c + 1.2 * e, a, c, e

def lerne(P, stunden, weiter=False):
    """P: name → path in the folder of the material. Every thousand steps the state is kept: an interrupted lesson goes on with --weiter"""
    FEN = json.load(open(P('lektion.json'))); B = torch.from_numpy(np.load(P('lektion_b.npy'), mmap_mode='r+')); Y = torch.from_numpy(np.load(P('lektion_y.npy')))
    netz = Netz().to(memory_format=torch.channels_last); G = [gaerten(f) for f in FEN]; TOPF = [t for t in ([i for i, f in enumerate(FEN) if f['flur'] == q and G[i]] for q in (False, True)) if t]
    print(sum(p.numel() for p in netz.parameters()), 'weights;', [len(t) for t in TOPF], 'windows, drawn and parcels, with', [sum(len(G[i]) for i in t) for t in TOPF], 'gardens', flush=True)
    opt = torch.optim.AdamW(netz.parameters(), 3e-3, weight_decay=2e-2); i = von = 0; schon = 0.0
    if weiter: z = torch.load(P('stand.pt')); netz.load_state_dict(z['netz']); opt.load_state_dict(z['opt']); i = von = z['i']; schon = z['anteil']; print('goes on at step', i, f'{schon:.0%} of the time')
    torch.set_num_threads(os.cpu_count()); [f(23 + von) for f in (torch.manual_seed, random.seed, np.random.seed)]; N = 10; ENDE = stunden * 3600; T = time.time() - schon * ENDE; mittel = np.zeros(4); mitlauf = {k: v.clone().float() for k, v in netz.state_dict().items()}
    def stapel():
        I, A, Z = [], [], []
        for _ in range(N):  # drawn gardens and parcels by turns, any click in a garden, turned, mirrored, a little larger or smaller
            i = random.choice(random.choice(TOPF)); r, c = random.choice(G[i]); e = random.choice(r); u, v = random.random() * 0.75, random.random() * 0.75; cx, cy = c[0] + (e[0] - c[0]) * u, c[1] + (e[1] - c[1]) * v
            w = random.random() * 2 * math.pi; gr = math.exp((random.random() - 0.5) * 0.4); sp = random.choice((1, -1)); co, si = math.cos(w) * gr, math.sin(w) * gr; q = 36 / W
            I.append(i); A.append([[co * sp * q, -si * q, cx / W], [si * sp * q, co * q, -cy / W]]); inv = np.linalg.inv(np.array([[co * sp, -si], [si * sp, co]])); Z.append(mein([tuple(((inv @ np.array([(p[0] - cx), -(p[1] - cy)])) / 36 + 1) / 2 * H) for p in r]))
        A = torch.tensor(A, dtype=torch.float32); I = torch.tensor(I); x = F.grid_sample(B[I].permute(0, 3, 1, 2).float(), F.affine_grid(A, (N, 3, K, K), align_corners=False), align_corners=False, padding_mode='reflection')
        y = Y[I].float(); y = torch.cat([y[:, :3] / 255, (y[:, 3:] % 2), (y[:, 3:] >= 2).float()], 1); y = F.grid_sample(y, F.affine_grid(A, (N, 5, H, H), align_corners=False), align_corners=False)
        # other summers, other cameras: colour, light, blur, sharpness, grain
        f = lambda a: (torch.rand(N, 1, 1, 1) - 0.5) * a; x = x / 255; g = x.mean(1, keepdim=True); x = g + (x - g) * (1 + f(1.0)); x = x * (1 + (torch.rand(N, 3, 1, 1) - 0.5) * 0.25); x = x.clamp(0, 1) ** torch.exp(f(0.8)); u = random.random()
        if u < 0.25: x = F.avg_pool2d(x, 3, 1, 1)
        elif u < 0.35: x = F.interpolate(F.avg_pool2d(x, 2), scale_factor=2, mode='bilinear', align_corners=False)
        elif u < 0.45: x = (x + 0.6 * (x - F.avg_pool2d(x, 3, 1, 1))).clamp(0, 1)
        x = x + torch.randn_like(x) * 0.025 * random.random(); return norm(x.clamp(0, 1) * 255).to(memory_format=torch.channels_last), y, torch.stack(Z)
    netz.train()
    while time.time() - T < ENDE:
        q = (time.time() - T) / ENDE
        for g in opt.param_groups: g['lr'] = 3e-3 * min(1, (i - von + 1) / 300) * 0.5 * (1 + math.cos(math.pi * q)) + 1e-5
        x, y, z = stapel()
        with torch.autocast('cpu', dtype=torch.bfloat16, enabled=BF16): p = netz(x)
        L = verlust(p, y, z); opt.zero_grad(); L[0].backward(); nn.utils.clip_grad_norm_(netz.parameters(), 3); opt.step(); i += 1; v = np.array([float(a.detach()) for a in L]); mittel = v if i == von + 1 else 0.98 * mittel + 0.02 * v
        for k, w in netz.state_dict().items(): mitlauf[k] = mitlauf[k] * 0.9985 + w.float() * 0.0015 if q > 0.5 else w.clone().float()  # (the mean of the last steps knows more than the last one)
        if i % 1000 == 0 or i == von + 20: print(f'{i:6d} {q:5.1%} of the time, loss {mittel.round(3)}', flush=True)
        if i % 1000 == 0: torch.save({'netz': netz.state_dict(), 'opt': opt.state_dict(), 'i': i, 'anteil': q}, P('stand.pt'))
    netz.load_state_dict({k: v.to(netz.state_dict()[k].dtype) for k, v in mitlauf.items()}); torch.save(netz.state_dict(), P('netz.pt')); print('done after', i, 'steps')

def ablege(pt, ziel):
    """→ what the page loads: whole numbers of eight bits, a scale for each map, the batch norm folded into weights and bias"""
    netz = Netz(); netz.load_state_dict(torch.load(pt)); netz.eval(); LAGEN, B = [], bytearray()
    for name, *_, von in PLAN:
        m = getattr(netz, name); c, bn = (m, None) if name == 'z' else (m[0], m[1]); g, b = c.weight, c.bias
        if bn: f = bn.weight / torch.sqrt(bn.running_var + bn.eps); g, b = g * f[:, None, None, None], bn.bias - bn.running_mean * f
        g, b = g.detach().numpy(), b.detach().numpy(); s = np.abs(g).reshape(len(g), -1).max(1) / 127 + 1e-9; an = len(B); B.extend(np.round(g / s[:, None, None, None]).astype(np.int8).tobytes()); B.extend(b'\0' * (-len(B) % 4))
        LAGEN.append({'name': name, 'von': von, 'form': list(g.shape), 'an': an, 'skala': len(B), 'schritt': c.stride[0], 'weit': c.dilation[0]}); B.extend(s.astype('<f4').tobytes()); B.extend(b.astype('<f4').tobytes())
    open(ziel + '.bin', 'wb').write(bytes(B)); json.dump({'v': 2, 'm': 0.25, 'lagen': LAGEN}, open(ziel + '.json', 'w')); print(ziel, len(B) // 1024, 'kB')
