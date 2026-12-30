"""The weights of the closer look (GENAU in viz3/src/grund/karte/schreber_bild.js), fitted to the table of miss.mjs. Needs numpy and scikit-learn.

    python3 tools/planer/schreber/passen.py <table>      prints how good the choice is on windows it has not seen, then the weights: the constant, 22 marks, 22 marks squared
"""
import sys
import numpy as np
from sklearn.linear_model import Ridge
from sklearn.model_selection import GroupKFold

n, fen, Y, F = [], [], [], []
for l in open(sys.argv[1]):
    t = l.rstrip('\n').split('\t'); n.append(int(t[0])); fen.append(t[1]); Y.append(float(t[2])); F.append([float(v) for v in t[3:27]])
n, Y, F = np.array(n), np.array(Y), np.array(F); nr = {f: i for i, f in enumerate(sorted(set(fen)))}; g = np.array([nr[f] for f in fen]); G = [np.where(n == k)[0] for k in np.unique(n)]
u0, v0, u1, v1 = F[:, 20:24].T; w, h = u1 - u0, v1 - v0; du, dv = np.abs(u0 + u1) / 2 / w, np.abs(v0 + v1) / 2 / h
A = np.column_stack([F[:, 1:19], np.maximum(du, dv), du ** 2 + dv ** 2, np.minimum(w, h) / 40, np.maximum(w, h) / 60]); Q = np.column_stack([A, A ** 2]); m, s = Q.mean(0), Q.std(0) + 1e-6


def sagt(p):
    r = np.array([Y[i[np.argmax(p[i])]] for i in G]); return f'{r.mean():.3f} in common, over 0.6 {np.mean(r > .6):.0%}, over 0.7 {np.mean(r > .7):.0%}'


P = np.zeros(len(Y)); passe = lambda i: Ridge(100).fit((Q[i] - m) / s, Y[i], sample_weight=0.3 + Y[i])
for tr, te in GroupKFold(5).split(Q, Y, g): P[te] = passe(tr).predict((Q[te] - m) / s)
print('quick look  ', sagt(F[:, 0])); print('closer look ', sagt(P), '(windows it has not seen)')
M = passe(slice(None)); c = M.coef_ / s; print([round(float(v), 4) for v in [M.intercept_ - (c * m).sum(), *c]])
