"""eye and pattern agree: how sure is it that this outline is that pattern? A softmax over the patterns that come into question and „none of these“, its few weights fitted to outlines named by hand
   python einig2.py nw.json tafel2.json [-v] [fest=z,deckt,…]      (the same as bau_sicher.js; NAH as there)"""
import json, sys, numpy as np
from scipy.optimize import minimize
N = json.load(open(sys.argv[1])); T = json.load(open(sys.argv[2])); W = json.load(open('/tmp/gh/auge/wahr.json')); v = '-v' in sys.argv; AB, VIELE = 5, 9
BUCH = json.load(open('/home/user/pavillon-ratscher/viz3/planer/blick/muster.json')); M = {m['id']: m for m in BUCH}
def like(m): l = m.get('like', {}); return {l: 0} if isinstance(l, str) else l
F = {m: m for m in M}
def wer(i):
    while F[i] != i: i = F[i]
    return i
for m in BUCH:
    for k, fern in like(m).items():
        if fern <= .8 and k in F: F[wer(m['id'])] = wer(k)
def fuer(nah):
    """BAUMUSTER.fuer: everybody's own nearness, or that of whoever it is like, so much further off"""
    z = {}
    for i, m in M.items():
        L = [nah.get(i)] + [nah[k] - f for k, f in like(m).items() if k in nah]; L = [x for x in L if x is not None]
        if L: z[i] = max(L)
    return z
import subprocess
# (the real thing, so that nothing differs)
js = "import fs from 'node:fs';const {BAUMUSTER}=await import('/home/user/pavillon-ratscher/viz3/src/grund/ideen/bau_muster.js');const b=JSON.parse(fs.readFileSync('/home/user/pavillon-ratscher/viz3/planer/blick/muster.json','utf8')),N=JSON.parse(fs.readFileSync(process.argv[1],'utf8')),R={};for(const [n,{nah}] of Object.entries(N)){const o=Object.fromEntries(Object.entries(nah).filter(([k])=>k[0]!=='-'));R[n]={alle:BAUMUSTER.fuer(b,o).map(e=>[e.m.id,e.z]),geht:BAUMUSTER.fuer(b,nah).length>0};}console.log(JSON.stringify(R))"
Z0 = json.loads(subprocess.run(['node', '--no-warnings', '--input-type=module', '-e', js, sys.argv[1]], capture_output=True, text=True, check=True).stdout)
def sagt(i, wort): return min(1, max([0] + [f * wort.get(k, 0) for k, f in M[i]['kinds'].items()]))
def stimmt(i, w): L = [x.replace('?', '') for x in w.split('|') if x]; return i in L or any(wer(i) == wer(x) for x in L if x in F)
D, fehlt = [], 0
for n in N:
    L = Z0[n]['alle']; L = [(i, z) for k, (i, z) in enumerate(L) if k < VIELE and z > L[0][1] - AB]; nah = N[n]['nah']; w = W.get(n, ''); neg = max([z for k, z in nah.items() if k[0] == '-'] or [-20]); K = []
    for i, z in L:
        e = T.get(n, {}).get(i)
        if e is None: fehlt += 1; continue
        if 'deckt' in e: K.append((i, [z, e['deckt'], e['erklaert'], min(.45, e['kanten']), sagt(i, N[n]['wort'])], e.get('gut', 0)))
    X = np.array([k[1] for k in K]).reshape(-1, 5); R = np.array([stimmt(k[0], w) for k in K], bool); fest = bool(w) and w[0] != '?'
    D.append(dict(n=n, X=X, R=R, ids=[k[0] for k in K], neg=neg, fest=fest, w=w, gut=np.array([k[2] for k in K]), geht=Z0[n]['geht']))
print(len(D), 'outlines', sum(d['fest'] for d in D), 'named; the right one is among them:', sum(bool(d['fest'] and d['R'].any()) for d in D), ' pairs missing', fehlt)
NAM = ['z', 'deckt', 'erklaert', 'kanten', 'p', 'nichts', 'nein']
def p(d, t):
    s = np.r_[t[5] + t[6] * max(-8, d['neg']), np.maximum(-12, d['X'][:, 0]) * t[0] + d['X'][:, 1] * t[1] + d['X'][:, 2] * t[2] + d['X'][:, 3] * t[3] + d['X'][:, 4] * t[4]]; s -= s.max(); e = np.exp(s); return e / e.sum()
def verlust(t, D):
    l = 0
    for d in D:
        q = p(d, t); r = q[1:][d['R']].sum() if d['fest'] else q[0] + q[1:][d['R']].sum(); l -= np.log(max(1e-6, r))
    return l + .5 * np.sum((np.array(t) / np.array([1, 10, 5, 8, 3, 8, 1])) ** 2)
t0 = np.array([.6, 8, 3, 3, 1, 6, .3]); lern = lambda D: minimize(verlust, t0, args=(D,), method='L-BFGS-B').x
t = lern(D); print('weights', dict(zip(NAM, [round(float(x), 2) for x in t])), 'loss', round(verlust(t, D), 1))
def wahl(d, q):
    if len(q) < 2: return -1, 0
    g = {}
    for j, i in enumerate(d['ids']): g.setdefault(wer(i), []).append(j)
    S = {k: q[1:][L].sum() for k, L in g.items()}; k = max(S, key=S.get); return max(g[k], key=lambda j: q[1 + j]), float(S[k])
rng = np.random.RandomState(1); idx = rng.permutation(len(D)); Z = []
for f in range(10):
    te = set(idx[f::10]); u = lern([d for i, d in enumerate(D) if i not in te])
    for i in te: q = p(D[i], u); Z.append((D[i], q, *wahl(D[i], q)))
# the choice as it is made today: the best fit with a little of what the eye says
def heute(d):
    if not len(d['ids']) or not d['geht']: return -1
    return int(np.argmax(d['gut'] + .07 * (d['X'][:, 0] - d['X'][:, 0].max()) + .06 * d['X'][:, 4]))
a = [(d, heute(d)) for d in D if d['fest']]; print('chosen right today:', sum(bool(j >= 0 and d['R'][j]) for d, j in a), 'of', len(a), ' by these weights:', sum(bool(j >= 0 and d['R'][j]) for d, q, j, s in Z if d['fest']), ' by the eye alone:', sum(bool(len(d['ids']) and d['R'][int(np.argmax(d['X'][:, 0]))]) for d in D if d['fest']))
def genau(d, j): L = [x.replace('?', '') for x in d['w'].split('|') if x]; return d['ids'][j] in L
for lo in (.35, .5, .6, .7, .8, .9):
    a = [(d, s, j) for d, q, j, s in Z if j >= 0 and s > lo]; r = sum(bool(d['R'][j]) for d, s, j in a); print(f'above {lo:.2f}: shown {len(a):3d}, right {r:3d} (exactly {sum(genau(d, j) for d, s, j in a)}), wrong {len(a) - r}', [(d['n'], d['ids'][j], round(s, 2), round(float(d['X'][j][1]), 2)) for d, s, j in a if not d['R'][j]][:9])
print('below .5 although named:', [(d['n'], d['ids'][j] if j >= 0 else '-', round(s, 2), d['w']) for d, q, j, s in Z if d['fest'] and not (j >= 0 and s > .5)])
if v:
    for d, q, j, s in sorted(Z, key=lambda e: -e[3]): print(d['n'], d['w'] or '–', d['ids'][j] if j >= 0 else '–', round(s, 2), 'yes' if j >= 0 and d['R'][j] else 'NO', [round(float(c), 2) for c in d['X'][j]] if j >= 0 else '', 'none', round(float(q[0]), 2))
