"""The small model learns to see like the large one. python lernen.py ti|s <rounds> [threads]
1. a straight line from its own features to the teacher's (closed form), 2. all of it, a little, with that line as the start."""
import sys, json, time, math, os, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
sys.path.insert(0, '/home/user/ml/arbeit'); import tvit, pickle
art, runden = sys.argv[1], float(sys.argv[2]); threads = int(sys.argv[3]) if len(sys.argv) > 3 else 4; torch.set_num_threads(threads); torch.manual_seed(3)
D = '/home/user/ml/'; TX = np.load(D + 'arbeit/texte.npz'); V = torch.from_numpy(TX['v']); KK = TX['k']; NAMEN = list(TX['id'])
def daten(teil):
    E = np.load(D + f'arbeit/lehrer_{teil}.npz'); e = dict(zip(E['i'], range(len(E['i'])))); ids = json.load(open(D + f'oi/px_{teil}.json')); A = np.load(D + f'oi/px_{teil}.npy', mmap_mode='r')
    n = [k for k, i in enumerate(ids) if i in e]; return A, np.array(n), torch.from_numpy(E['e'][[e[ids[k]] for k in n]].astype(np.float32)), [ids[k] for k in n]
bild = lambda A, n: torch.from_numpy(np.ascontiguousarray(A[np.sort(n)])).permute(0, 3, 1, 2).float() / 127.5 - 1
class Klein(nn.Module):
    def __init__(s):
        super().__init__(); s.v, _ = tvit.klein(art); d = s.v.cls.shape[-1]; s.k = nn.Linear(2 * d, 768)
    def zuege(s, x): t = s.v.tokens(x); return torch.cat([t[:, 0], t[:, 1:].mean(1)], 1)
    def forward(s, x):
        z = s.zuege(x).float()
        with torch.autocast('cpu', enabled=False): return F.normalize(s.k(z), dim=1)
def lauf(M, A, n, nur=False, N=64):
    M.eval(); L = []
    with torch.inference_mode(), torch.autocast('cpu', torch.bfloat16):
        for a in range(0, len(n), N): x = bild(A, n[a:a + N]); L.append((M.zuege(x) if nur else M(x)).float())
    return torch.cat(L)
import importlib.util
def guete(e, et, ids, teil):
    s, st = 112.9 * e @ V.T - 16.77, 112.9 * et @ V.T - 16.77; stark = st > -6
    print(f'   Kosinus {F.cosine_similarity(e, et).mean():.4f}  Fehler der Logits {(s - st).abs().mean():.2f}, wo stark {(s - st).abs()[stark].mean():.2f}', end='  ')
    C = np.stack([s.numpy()[:, KK == c].max(1) for c in range(len(NAMEN))], 1); LAB = pickle.load(open(D + 'arbeit/labels_klein.pkl', 'rb'))[teil]
    import paare; v = [paare.ap(C[:, NAMEN.index(a)], ids, LAB, b) for a, b in paare.PAAR.items()]; v = [x for x in v if x is not None]; print(f'AP {np.mean(v):.3f} über {len(v)}', flush=True); return float(np.mean(v))
if __name__ == '__main__':
    A, n, E, _ = daten('train'); Av, nv, Ev, iv = daten('val'); print(art, len(n), 'Bilder', len(nv), 'zur Prüfung', flush=True)
    M = Klein(); t0 = time.time(); start = D + f'arbeit/klein_{art}_0.pt'
    if os.path.exists(start): M.load_state_dict(torch.load(start)); print('Gerade geladen', flush=True)
    else: f = lauf(M, A, n, True); fv = lauf(M, Av, nv, True); print('Züge', round(time.time() - t0), 's', flush=True)
    if not os.path.exists(start):
        m, sd = f.mean(0), f.std(0) + 1e-6; X = torch.cat([(f - m) / sd, torch.ones(len(f), 1)], 1).double(); G = X.T @ X; B = torch.linalg.solve(G + 300 * torch.eye(len(G), dtype=torch.double), X.T @ E.double()).float()
        M.k.weight.data = (B[:-1] / sd[:, None]).T.contiguous(); M.k.bias.data = B[-1] - (B[:-1] / sd[:, None]).T @ m; print('nur die Gerade:', end=''); guete(F.normalize(M.k(fv), dim=1).detach(), Ev, iv, 'val')
        torch.save(M.state_dict(), D + f'arbeit/klein_{art}_0.pt')
    if runden <= 0: sys.exit()
    N = 64; S = int(runden * len(n) / N); kopf = [p for p in M.k.parameters()]; rumpf = [p for p in M.v.parameters()]; lr = {'ti': 6e-5, 's': 4e-5}[art]
    O = torch.optim.AdamW([{'params': rumpf, 'lr': lr, 'g': lr}, {'params': kopf, 'lr': 4 * lr, 'g': 4 * lr}], weight_decay=0.03, betas=(0.9, 0.98)); Q = np.random.default_rng(5); P = np.concatenate([Q.permutation(len(n)) for _ in range(math.ceil(runden) + 1)]); t0 = time.time(); mit = 0
    for s in range(S):
        z = min(1, (s + 1) / 150) * 0.5 * (1 + math.cos(math.pi * s / S))
        for g in O.param_groups: g['lr'] = g['g'] * z
        o = np.sort(P[s * N:(s + 1) * N]); x = bild(A, n[o]); y = E[torch.from_numpy(o)]
        if Q.random() < 0.5: x = x.flip(3)
        M.train()
        with torch.autocast('cpu', torch.bfloat16): e = M(x)
        a, b = 112.9 * e @ V.T - 16.77, 112.9 * y @ V.T - 16.77; w = torch.sigmoid((b + 7) * 0.9) * 3 + 0.25
        l = 4 * (1 - (e * y).sum(1)).mean() + 0.12 * (w * F.smooth_l1_loss(a.clamp(min=-14), b.clamp(min=-14), reduction='none')).mean()
        l.backward(); torch.nn.utils.clip_grad_norm_(M.parameters(), 1.); O.step(); O.zero_grad(); mit = mit * 0.98 + l.item() * 0.02 if s else l.item()
        if s % 50 == 49: print(s + 1, '/', S, 'Verlust', round(mit, 4), round(time.time() - t0), 's', flush=True)
        if s % 500 == 499 or s == S - 1: guete(lauf(M, Av, nv), Ev, iv, 'val'); torch.save(M.state_dict(), D + f'arbeit/klein_{art}.pt')
    At, nt, Et, it = daten('test'); print('Prüfteil test', end=''); guete(lauf(M, At, nt), Et, it, 'test')
