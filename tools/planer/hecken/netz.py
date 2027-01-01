# The net of lernen.py: its shape is that of the net for the allotments (viz3/src/grund/karte/schreber_netz.js reckons both), so only numbers go to the browser.
import json, math, os, pickle, random, time
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
KAN = [14, 24, 28, 44, 28]  # channels of a, b, c, d to h, i
K = 192  # pixels of a lesson: 48 m

def norm(x): x = x.float() / 255; m = x.mean((2, 3), keepdim=True); s = x.std((1, 2, 3), keepdim=True); return (x - m) / (s + 0.03)
class Netz(nn.Module):
    """25 cm in, half a metre out: hedge, and any woody plant taller than a metre"""
    def __init__(self, k=KAN):
        super().__init__(); c = lambda a, b, s=1, d=1: nn.Sequential(nn.Conv2d(a, b, 3, s, d, d, bias=False), nn.BatchNorm2d(b), nn.ReLU(True)); A, B, C, E, I = k
        self.a = c(3, A); self.b = c(A, B, 2); self.c = c(B, C); self.d = c(C, E, 2); self.e = c(E, E, 1, 2); self.f = c(E, E, 1, 4); self.g = c(E, E, 1, 8); self.h = c(E, E, 1, 2); self.i = c(E + C, I); self.z = nn.Conv2d(I, 2, 1)
    def forward(self, x):
        k = self.c(self.b(self.a(x))); t = self.d(k)
        for l in (self.e, self.f, self.g, self.h): t = t + l(t)
        return self.z(self.i(torch.cat([F.interpolate(t, scale_factor=2, mode='nearest'), k], 1)))

def ziehe(X, Y, k):
    """k lessons, turned, mirrored, a fifth larger or smaller, in other light"""
    I = torch.randint(0, len(X), (k,)); w = (torch.rand(k) * 360 - 180) * math.pi / 180; r = K / X.shape[-1]; z = torch.exp((torch.rand(k) - 0.5) * 0.4); sp = torch.where(torch.rand(k) < 0.5, 1.0, -1.0); c, s = torch.cos(w) * z * r, torch.sin(w) * z * r; tx, ty = ((torch.rand(k) * 2 - 1) * (1 - r * 1.05) * 0.8 for _ in range(2))
    A = torch.stack([torch.stack([c * sp, -s, tx], 1), torch.stack([s * sp, c, ty], 1)], 1); hol = lambda Z, n, q: F.grid_sample(Z[I].float(), F.affine_grid(A, (k, Z.shape[1], n, n), align_corners=False), align_corners=False, padding_mode=q); x = hol(X, K, 'reflection') / 255; y = hol(Y, K // 2, 'zeros')
    f = lambda a: (torch.rand(k, 1, 1, 1) - 0.5) * a; g = x.mean(1, keepdim=True); x = g + (x - g) * (1 + f(1.1)); x = x * (1 + (torch.rand(k, 3, 1, 1) - 0.5) * 0.3); x = x.clamp(0, 1) ** torch.exp(f(0.8))
    if random.random() < 0.3: x = F.avg_pool2d(x, 3, 1, 1)
    return norm((x + torch.randn_like(x) * 0.02 * random.random()).clamp(0, 1) * 255).to(memory_format=torch.channels_last), y

def v_hoehen(p, y):
    """what the laser knows of every cell"""
    H, G, kh, kg = y[:, 0], y[:, 1], (y[:, 2] > .5).float(), (y[:, 3] > .5).float(); bce = lambda q, t, w=None: F.binary_cross_entropy_with_logits(q, t, reduction='none', pos_weight=w)
    a = (bce(p[:, 0], H, torch.tensor(3.)) * kh).sum() / (kh.sum() + 1); b = (bce(p[:, 1], G) * kg).sum() / (kg.sum() + 1); q, t = torch.sigmoid(p[:, 0]) * kh, H * kh; return a + 0.4 * b + 0.6 * (1 - (2 * (q * t).sum() + 1) / (q.sum() + t.sum() + 1))
SCHUB = [(a, b) for a in range(-2, 3) for b in range(-2, 3) if a * a + b * b <= 5]
def schiebe(x, a, b): return F.pad(x, (max(b, 0), max(-b, 0), max(a, 0), max(-a, 0)))[..., max(-a, 0):max(-a, 0) + x.shape[-2], max(-b, 0):max(-b, 0) + x.shape[-1]]
def v_linien(p, y):
    """a drawn line may lie a metre beside its hedge: over some metres it is moved to where the net sees most of one; there it has to be, and nowhere else near by. (To ask only for the best
    cell near by does not do: the net then strews dots.) What the net is sure of and nobody has drawn may well be a hedge: that costs little"""
    k, w = (y[:, :1] > .4).float(), y[:, 1:2]; q = p[:, :1]
    with torch.no_grad():
        n = F.avg_pool2d(k, 13, 1, 6) + 1e-4; best = torch.stack([F.avg_pool2d(k * F.softplus(-schiebe(q, -a, -b)), 13, 1, 6) / n + .03 * (a * a + b * b) ** .5 for a, b in SCHUB]).argmin(0); T = torch.zeros_like(k)
        for i, (a, b) in enumerate(SCHUB): T = torch.maximum(T, schiebe(k * (best == i), a, b))
        fern = 1 - F.max_pool2d(T, 3, 1, 1); W = w * fern * torch.maximum((w > .5).float(), torch.where(torch.sigmoid(q) > .8, .15, 1.)) + .4 * (w < .1).float() * fern
    z = torch.sigmoid(q); return (4 * F.softplus(-q) * T + F.softplus(q) * W).sum() / (T.sum() + W.sum() + 1) + 0.5 * (1 - (2 * (z * T).sum() + 1) / ((z * (T + W)).sum() + T.sum() + 1))

def pruefe(netz, D, jede=1):
    """on what was kept: of the cells said to be hedge how many are one, how many of the hedge's cells are found (Saxony, half a metre off allowed); how many drawn ones are found elsewhere"""
    netz.eval(); s = np.zeros(4); da = {}; weit = lambda q: F.max_pool2d(q.float()[None, None], 3, 1, 1)[0, 0] > 0; sieht = lambda x: torch.sigmoid(netz(norm(torch.from_numpy(x.copy()).permute(2, 0, 1)[None])))[:, :1]
    with torch.no_grad():
        for x, y in zip(D['sn_test']['x'][::jede], D['sn_test']['y'][::jede]): y = torch.from_numpy(y.astype(np.float32)); g = y[2] > .5; a = (sieht(x)[0, 0] > .5) & g; w = (y[0] > .4) & g; s += [float(v.sum()) for v in (a & weit(w), a, w & weit(a), w)]
        for x, y, l in zip(D['os_test']['x'][::jede], D['os_test']['y'][::jede], D['os_test']['land'][::jede]): da.setdefault(l, []).append(F.max_pool2d(F.avg_pool2d(sieht(x), 3, 1, 1), 5, 1, 2)[0, 0].numpy()[y[0] > .4])
    netz.train(); return s[0] / max(1, s[1]), s[2] / max(1, s[3]), {l: round(float((np.concatenate(q) > .5).mean()), 2) for l, q in da.items()}

def gib_aus(netz, ziel, **mehr):
    """the normalisation folded in, a byte a weight, as schreber_netz.js reads it"""
    netz.eval(); aus, S = bytearray(), []
    def lege(name, g, b, **k):
        g = g.detach().numpy(); b = b.detach().numpy(); s = np.abs(g).reshape(g.shape[0], -1).max(1) / 127 + 1e-9; S.append({'name': name, 'form': list(g.shape), 'an': len(aus), **k}); aus.extend(np.round(g / s[:, None, None, None]).astype(np.int8).tobytes()); aus.extend(b'\0' * (-len(aus) % 4)); S[-1]['skala'] = len(aus); aus.extend(s.astype('<f4').tobytes()); aus.extend(b.astype('<f4').tobytes())
    for name, st, di in (('a', 1, 1), ('b', 2, 1), ('c', 1, 1), ('d', 2, 1), ('e', 1, 2), ('f', 1, 4), ('g', 1, 8), ('h', 1, 2), ('i', 1, 1)): c, bn = getattr(netz, name)[0], getattr(netz, name)[1]; f = bn.weight / torch.sqrt(bn.running_var + bn.eps); lege(name, c.weight * f[:, None, None, None], bn.bias - bn.running_mean * f, schritt=st, weit=di)
    lege('z', netz.z.weight, netz.z.bias, schritt=1, weit=1); open(ziel + '.bin', 'wb').write(bytes(aus)); json.dump({'v': 1, 'm': 0.25, **mehr, 'lagen': S}, open(ziel + '.json', 'w')); print(len(aus), 'bytes')

def lerne(P, minuten, von, name, ziel):
    torch.manual_seed(7); random.seed(7); D = pickle.load(open(P('lektionen.pkl'), 'rb')); hin = lambda q: (torch.from_numpy(q['x']).permute(0, 3, 1, 2), torch.from_numpy(q['y'])); A, B = hin(D['sn']), hin(D['os']); netz = Netz().to(memory_format=torch.channels_last)
    if von: netz.load_state_dict(torch.load(P(von + '.pt')))
    opt = torch.optim.AdamW(netz.parameters(), 3e-3, weight_decay=1e-3); t1 = time.time(); zeit = 60 * minuten; i, naechste = 0, 120
    while time.time() - t1 < zeit:
        for g in opt.param_groups: g['lr'] = 3e-3 * min(1, (i + 1) / 60) * 0.5 * (1 + math.cos(math.pi * (time.time() - t1) / zeit)) + 2e-5
        x1, y1 = ziehe(*A, 8); x2, y2 = ziehe(*B, 6)
        with torch.autocast('cpu', dtype=torch.bfloat16): p = netz(torch.cat([x1, x2]))  # (twice as fast where the processor has AMX, no slower elsewhere)
        p = p.float(); l = v_hoehen(p[:8], y1) + v_linien(p[8:], y2); opt.zero_grad(); l.backward(); nn.utils.clip_grad_norm_(netz.parameters(), 2); opt.step(); i += 1
        if time.time() - t1 > naechste: naechste += max(120, zeit / 12); r, f, da = pruefe(netz, D, 5); print(f'{i} {time.time() - t1:.0f} s: right {r:.3f} found {f:.3f}, drawn ones {da}', flush=True); torch.save(netz.state_dict(), P(name + '.pt'))
    r, f, da = pruefe(netz, D); print(f'end {i}: right {r:.3f} found {f:.3f}, drawn ones {da}'); torch.save(netz.state_dict(), P(name + '.pt')); gib_aus(netz, ziel, guete=[round(r, 3), round(f, 3)], gelernt=len(A[0]) + len(B[0]))
