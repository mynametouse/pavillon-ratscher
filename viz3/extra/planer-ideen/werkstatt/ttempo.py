import sys, time, torch, numpy as np; sys.path.insert(0, '/home/user/ml/arbeit'); import tvit
torch.set_num_threads(4)
def miss(M, px, n, bf):
    x = torch.rand(n, 3, px // 16, px // 16).repeat_interleave(16, 2).repeat_interleave(16, 3) * 2 - 1
    with torch.inference_mode(), torch.autocast('cpu', torch.bfloat16, enabled=bf):
        y = M(x); t = time.time(); k = 0
        while time.time() - t < 4: M(x); k += n
    return y.float(), round((time.time() - t) / k * 1000, 1)
L, t, b = tvit.lehrer(); torch.manual_seed(1); a, ta = miss(L, 256, 8, False); torch.manual_seed(1); c, tc = miss(L, 256, 8, True)
print('Lehrer', ta, 'ms, bf16', tc, 'ms, Kosinus', torch.cosine_similarity(a, c).min().item())
for art in ('ti', 's'):
    M, _ = tvit.klein(art); M.eval(); print(art, miss(M, 224, 16, False)[1], 'ms, bf16', miss(M, 224, 16, True)[1])
    M.train(); O = torch.optim.AdamW(M.parameters(), 1e-5); x = torch.rand(32, 3, 224, 224); t0 = time.time()
    for _ in range(3):
        with torch.autocast('cpu', torch.bfloat16): l = M(x).float().pow(2).mean()
        l.backward(); O.step(); O.zero_grad()
    print('  Training', round((time.time() - t0) / 96 * 1000, 1), 'ms je Bild')
