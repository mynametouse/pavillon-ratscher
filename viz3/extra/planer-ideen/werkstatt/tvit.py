"""The same ViTs in PyTorch (for the teacher at speed and for training the small one)."""
import sys, numpy as np, torch, torch.nn as nn, torch.nn.functional as F
sys.path.insert(0, '/home/user/ml/arbeit')
T = lambda a: torch.from_numpy(np.ascontiguousarray(a).astype(np.float32))
class Attn(nn.Module):
    def __init__(s, D, H):
        super().__init__(); s.H = H; s.q, s.k, s.v, s.o = (nn.Linear(D, D) for _ in range(4))
    def forward(s, x, y=None):
        y = x if y is None else y; B, N, D = x.shape; f = lambda z: z.view(B, -1, s.H, D // s.H).transpose(1, 2)
        return s.o(F.scaled_dot_product_attention(f(s.q(x)), f(s.k(y)), f(s.v(y))).transpose(1, 2).reshape(B, N, D))
class Mlp(nn.Module):
    def __init__(s, D, M=4): super().__init__(); s.a, s.b = nn.Linear(D, D * M), nn.Linear(D * M, D)
    def forward(s, x): return s.b(F.gelu(s.a(x), approximate='tanh'))
class Block(nn.Module):
    def __init__(s, D, H): super().__init__(); s.n0, s.n1, s.at, s.m = nn.LayerNorm(D, 1e-6), nn.LayerNorm(D, 1e-6), Attn(D, H), Mlp(D)
    def forward(s, x): x = x + s.at(s.n0(x)); return x + s.m(s.n1(x))
class Vit(nn.Module):
    def __init__(s, D, H, px, cls=True, mp=False, n=12, P=16):
        super().__init__(); N = (px // P) ** 2; s.px = px
        s.e = nn.Conv2d(3, D, P, P); s.pos = nn.Parameter(torch.zeros(1, N + cls, D)); s.cls = nn.Parameter(torch.zeros(1, 1, D)) if cls else None
        s.b = nn.ModuleList(Block(D, H) for _ in range(n)); s.norm = nn.LayerNorm(D, 1e-6)
        if mp: s.probe = nn.Parameter(torch.zeros(1, 1, D)); s.mat, s.mln, s.mm = Attn(D, H), nn.LayerNorm(D, 1e-6), Mlp(D)
        s.mp = mp
    def tokens(s, x):  # x: n,3,px,px in [-1,1]
        x = s.e(x).flatten(2).transpose(1, 2)
        if s.cls is not None: x = torch.cat([s.cls.expand(x.shape[0], -1, -1), x], 1)
        x = x + s.pos
        for b in s.b: x = b(x)
        return s.norm(x)
    def forward(s, x):
        x = s.tokens(x)
        if s.mp: y = s.mat(s.probe.expand(x.shape[0], -1, -1), x); return (y + s.mm(s.mln(y)))[:, 0]
        return x
def lin(m, w, b): D = m.in_features; m.weight.data = T(w.reshape(D, -1) if w.shape[0] == D else w.reshape(-1, m.out_features)).T.contiguous(); m.bias.data = T(b.reshape(-1))
def ln(m, p): m.weight.data, m.bias.data = T(p[0]), T(p[1])
def att(m, A):
    D = m.q.in_features
    for k in 'qkv': lin(getattr(m, k), A[k][0].reshape(D, D), A[k][1])
    lin(m.o, A['o'][0].reshape(D, D), A['o'][1])
def fuelle(M, W):
    M.e.weight.data = T(W['E'][0].transpose(3, 2, 0, 1)); M.e.bias.data = T(W['E'][1]); M.pos.data = T(W['pos'])
    if W['cls'] is not None: M.cls.data = T(W['cls'])
    for b, L in zip(M.b, W['L']): ln(b.n0, L['ln0']); ln(b.n1, L['ln1']); att(b.at, L['at']); lin(b.m.a, *L['m0']); lin(b.m.b, *L['m1'])
    ln(M.norm, W['norm'])
    if M.mp: m = W['map']; M.probe.data = T(m['probe']); att(M.mat, m['at']); ln(M.mln, m['ln']); lin(M.mm.a, *m['m0']); lin(M.mm.b, *m['m1'])
    return M
def lehrer():
    import vitnp; W = vitnp.siglip('/home/user/ml/gewichte/siglip2_b16_256.npz', 'img'); return fuelle(Vit(768, 12, 256, cls=False, mp=True), W).eval(), float(W['t'][0]), float(W['b'][0])
def klein(art='s'):
    import vitnp; W = vitnp.augreg(f'/home/user/ml/gewichte/{art}16_i21k.npz'); D = W['cls'].shape[-1]; return fuelle(Vit(D, D // 64, 224), W), W['head']
