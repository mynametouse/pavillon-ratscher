# step 5: a net that says of every half metre what it is: paved, roof, lawn, tree, soil, water. Taught by what infrared, heights and the official map allow there (lehren.py), starting from
# the allotments' net.   python tools/planer/auge/lerne.py HOURS [--warm other.pt] [--weiter] [--plan klein] [--lehrer netz.pt] → netz-gross.pt
import sys, json, math, os, random, time, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'schreber')); import netz as NZ
from netz import norm, gross
D = os.environ.get('AUGE', '/tmp/auge/'); K, H, N = 288, 144, 10; C = 6; BF = bool(NZ.BF16)
GROSS = [(n, a, k, s, w, [q for q in v if q != 'klick']) for n, a, k, s, w, v in NZ.PLAN if n != 'z'] + [('z', C, 1, 1, 1, ['i+j'])]
SINNE = 5   # wall of the map, green in infrared, known, height, known
GROSS = [(n, a, k, s, w, v + ['karte'] if n in ('c', 'j') else v) for n, a, k, s, w, v in GROSS]
def schmal(t): return [(n, {'z': C}.get(n, t(n, a)), k, s, w, v) for n, a, k, s, w, v in GROSS]
PLAENE = {'gross': GROSS, 'klein': schmal(lambda n, a: {16: 16, 32: 24, 64: 40, 128: 72}.get(a, a))}
class Netz(nn.Module):
    def __init__(s, plan):
        super().__init__(); k = {'bild': 3, 'karte': SINNE}; s.plan = plan
        for name, aus, kern, schritt, weit, von in plan:
            ein = sum(k[q.split('+')[0]] for q in von); k[name] = aus; c = nn.Conv2d(ein, aus, kern, schritt, weit * (kern // 2), weit, bias=name == 'z')
            setattr(s, name, c if name == 'z' else nn.Sequential(c, nn.BatchNorm2d(aus), nn.ReLU()))
    def forward(s, x, kk):
        M = {'bild': x, 'karte': kk}
        def summe(q): L = [M[n] for n in q.split('+')]; m = max(a.shape[-1] for a in L); return sum(gross(a, m) for a in L[1:]) + gross(L[0], m) if len(L) > 1 else L[0]
        for name, *_, von in s.plan: L = [summe(q) for q in von]; m = max(a.shape[-1] for a in L); M[name] = getattr(s, name)(torch.cat([gross(a, m) for a in L], 1) if len(L) > 1 else gross(L[0], m))
        return M['z']
def warm(netz, datei):
    a = torch.load(datei); a = a.get('netz', a); b = netz.state_dict()
    for k, v in b.items():
        if k in a and a[k].shape == v.shape: b[k] = a[k]
        elif k in a and a[k].dim() == 4 and a[k].shape[1] + SINNE == v.shape[1]: v = torch.zeros_like(v); v[:, :a[k].shape[1]] = a[k]; b[k] = v
        else: print('new', k, tuple(v.shape))
    netz.load_state_dict(b)
def sinne(k, rot, hoch, weg=None):   # k: N × 3 × H × H (house number, infrared, height) → what the net is told
    h, r, z = k[:, 0], k[:, 1], k[:, 2]; N_ = len(k); haus = h > 0
    if weg is not None: haus &= ~torch.gather(weg, 1, h.long().flatten(1)).view_as(haus)
    rd = (r < 255) & rot.view(-1, 1, 1); hd = (z < 255) & hoch.view(-1, 1, 1)
    return torch.stack([haus.float() * 1.5, torch.where(rd, ((r - 100) / 20).clamp(-2, 3), 0.), rd.float(), torch.where(hd, ((z - 20) / 40).clamp(-0.25, 2.5), 0.), hd.float()], 1)
BIT = torch.tensor([1, 2, 4, 8, 16, 32]); GEW = torch.ones(64); GEW[0] = 0
for k, v in {1: 1.6, 2: 1.4, 4: 1.0, 8: 1.3, 16: 1.6, 32: 3.0, 17: 1.0, 10: 0.7, 12: 0.5, 19: 0.8, 21: 0.5, 20: 0.8}.items(): GEW[k] = v
DARF = ((torch.arange(64)[:, None] & BIT[None]) > 0)
def verlust(p, y):   # −log of what the allowed ones have together
    p = p.float(); m = DARF[y].permute(0, 3, 1, 2); l = torch.logsumexp(p, 1) - torch.logsumexp(p.masked_fill(~m & (y > 0)[:, None], -30), 1); w = GEW[y]
    r = F.max_pool2d(y[:, None].float(), 3, 1, 1)[:, 0] != y; w = w * (1 + 0.7 * r.float()); return (l * w).sum() / (w.sum() + 1)
def guete(netz, X, Y, Kn, I, alles):
    netz.eval(); T = np.zeros((C, C)); an = torch.tensor([bool(alles)])
    with torch.no_grad(), torch.autocast('cpu', dtype=torch.bfloat16, enabled=BF):
        for i in I: p = netz(norm(torch.from_numpy(np.array(X[i:i + 1])).permute(0, 3, 1, 2)), sinne(torch.from_numpy(np.array(Kn[i:i + 1])).float(), an, an))[0].float().argmax(0).numpy(); y = np.array(Y[i]); [T.__setitem__(c, T[c] + np.bincount(p[y == 1 << c], minlength=C)) for c in range(C)]
    netz.train(); iou = [T[c, c] / (T[c].sum() + T[:, c].sum() - T[c, c] + 1) for c in range(C)]; return np.array(iou).round(3), (T / (T.sum(1, keepdims=True) + 1)).round(2)
if __name__ == '__main__':
    A = sys.argv; STD = float(A[1]); plan = A[A.index('--plan') + 1] if '--plan' in A else 'gross'; name = A[A.index('--name') + 1] if '--name' in A else plan; faden = int(os.environ.get('FADEN', 4)); torch.set_num_threads(faden)
    X, Y, ID = np.load(D + 'x.npy', mmap_mode='r'), np.load(D + 'y2.npy', mmap_mode='r'), np.load(D + 'id2.npy'); Kn = np.load(D + 'k.npy', mmap_mode='r'); PR = [i for i in range(len(ID)) if i % 13 == 5]; LE = np.array([i for i in range(len(ID)) if i % 13 != 5])
    netz = Netz(PLAENE[plan]).to(memory_format=torch.channels_last); print(plan, sum(p.numel() for p in netz.parameters()), 'weights', len(LE), 'windows', len(PR), 'kept back', flush=True)
    if '--warm' in A: warm(netz, A[A.index('--warm') + 1])
    LR = 1.5e-3 if plan == 'gross' else 3e-3; opt = torch.optim.AdamW(netz.parameters(), LR, weight_decay=2e-2); i = von = 0; schon = 0.0
    if '--weiter' in A: z = torch.load(D + f'stand-{name}.pt'); netz.load_state_dict(z['netz']); opt.load_state_dict(z['opt']); i = von = z['i']; schon = z['anteil']; print('goes on at', i, schon)
    L2 = None
    if '--lehrer' in A: L2 = Netz(GROSS); L2.load_state_dict(torch.load(A[A.index('--lehrer') + 1])); L2.eval()
    [f(77 + von) for f in (torch.manual_seed, random.seed, np.random.seed)]; ENDE = STD * 3600; T = time.time() - schon * ENDE; mit = 0.0; lauf = {k: v.clone().float() for k, v in netz.state_dict().items()}
    def stapel():
        I = np.random.choice(LE, N); M = []
        for _ in range(N): w = random.random() * 2 * math.pi; g = math.exp((random.random() - 0.5) * 0.44) * K / 384; sp = random.choice((1, -1)); co, si = math.cos(w) * g, math.sin(w) * g; r = 0.28; M.append([[co * sp, -si, (random.random() * 2 - 1) * r], [si * sp, co, (random.random() * 2 - 1) * r]])
        M = torch.tensor(M, dtype=torch.float32); x = torch.from_numpy(np.stack([X[i] for i in I])).permute(0, 3, 1, 2).float(); y = torch.from_numpy(np.stack([Y[i] for i in I])).float()[:, None]
        x = F.grid_sample(x, F.affine_grid(M, (N, 3, K, K), align_corners=False), align_corners=False, padding_mode='reflection'); y = F.grid_sample(y, F.affine_grid(M, (N, 1, H, H), align_corners=False), mode='nearest', align_corners=False)[:, 0].round().long()
        k = torch.from_numpy(np.stack([Kn[i] for i in I])).float(); V = M.clone(); V[:, :, 2] += (torch.rand(N, 2) - 0.5) * 2 * 0.7 / 48   # (the map lies up to 70 cm beside the photo)
        kh = F.grid_sample(k[:, :1], F.affine_grid(V, (N, 1, H, H), align_corners=False), mode='nearest', align_corners=False); kr = F.grid_sample(k[:, 1:], F.affine_grid(M, (N, 2, H, H), align_corners=False), mode='nearest', align_corners=False, padding_mode='border')
        # houses the map does not know: the small ones most of all
        weg = torch.zeros(N, 256, dtype=torch.bool)
        for a in range(N): g_ = torch.bincount(k[a, 0].long().flatten(), minlength=256) / 4; weg[a] = torch.rand(256) < (1.0 if random.random() < 0.05 else torch.where(g_ < 20, 0.6, torch.where(g_ < 50, 0.45, torch.where(g_ < 110, 0.2, 0.06))))
        kr[:, 0] = torch.where(kr[:, 0] < 255, (kr[:, 0] + (torch.rand(N, 1, 1) - 0.5) * 9).clamp(0, 250), 255.); kk = sinne(torch.cat([kh, kr], 1), torch.rand(N) < 0.55, torch.rand(N) < 0.55, weg)
        f = lambda a: (torch.rand(N, 1, 1, 1) - 0.5) * a; x = x / 255; g = x.mean(1, keepdim=True); x = g + (x - g) * (1 + f(1.0)); x = x * (1 + (torch.rand(N, 3, 1, 1) - 0.5) * 0.22); x = x.clamp(0, 1) ** torch.exp(f(0.8)); u = random.random()
        if u < 0.25: x = F.avg_pool2d(x, 3, 1, 1)
        elif u < 0.33: x = F.interpolate(F.avg_pool2d(x, 2), scale_factor=2, mode='bilinear', align_corners=False)
        elif u < 0.45: x = (x + 0.6 * (x - F.avg_pool2d(x, 3, 1, 1))).clamp(0, 1)
        x = x + torch.randn_like(x) * 0.025 * random.random(); return norm(x.clamp(0, 1) * 255).to(memory_format=torch.channels_last), kk.to(memory_format=torch.channels_last), y
    netz.train()
    while time.time() - T < ENDE:
        q = (time.time() - T) / ENDE
        for g in opt.param_groups: g['lr'] = LR * min(1, (i - von + 1) / 200) * 0.5 * (1 + math.cos(math.pi * q)) + 1e-5
        x, kk, y = stapel()
        with torch.autocast('cpu', dtype=torch.bfloat16, enabled=BF): p = netz(x, kk)
        l = verlust(p, y)
        if L2 is not None:
            with torch.no_grad(), torch.autocast('cpu', dtype=torch.bfloat16, enabled=BF): t = L2(x, kk)
            l = 0.5 * l + 1.0 * F.kl_div(F.log_softmax(p.float(), 1), F.softmax(t.float(), 1), reduction='none').sum(1).mean()
        opt.zero_grad(); l.backward(); nn.utils.clip_grad_norm_(netz.parameters(), 3); opt.step(); i += 1; mit = float(l) if i == von + 1 else 0.98 * mit + 0.02 * float(l)
        for k, w in netz.state_dict().items(): lauf[k] = lauf[k] * 0.998 + w.float() * 0.002 if q > 0.4 else w.clone().float()
        if i % 250 == 0 or i == von + 20: print(f'{i:6d} {q:5.1%} loss {mit:.3f} {(time.time() - T):.0f} s', flush=True)
        if i % 500 == 0:
            torch.save({'netz': netz.state_dict(), 'opt': opt.state_dict(), 'i': i, 'anteil': q}, D + f'stand-{name}.pt'); alt = {k: v.clone() for k, v in netz.state_dict().items()}; netz.load_state_dict({k: v.to(alt[k].dtype) for k, v in lauf.items()}); torch.save(netz.state_dict(), D + f'mittel-{name}.pt'); [print('   IoU paved roof lawn tree soil water', 'all there is ' if a else 'photo and map', guete(netz, X, Y, Kn, PR[a::4], a)[0], flush=True) for a in (0, 1)]; netz.load_state_dict(alt)
    netz.load_state_dict({k: v.to(netz.state_dict()[k].dtype) for k, v in lauf.items()}); torch.save(netz.state_dict(), D + f'netz-{name}.pt'); G = [guete(netz, X, Y, Kn, PR, a) for a in (0, 1)]; print('done after', i, 'steps'); [print(a, g[0], '\n', g[1]) for a, g in zip(('photo and map', 'all there is'), G)]
