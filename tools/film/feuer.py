# for the introduction film (tools/film/schnitt.py): a camp fire – the low breath of the flames, crackling, now and then a crack; and a brook: many small bubbles over soft noise
import os, sys, wave
import numpy as np
ZIEL = sys.argv[1] if len(sys.argv) > 1 else '.'
R = np.random.default_rng(7); SR = 48000
def tief(x, f):  # one pole, twice
    a = 1 - np.exp(-2 * np.pi * f / SR)
    from scipy.signal import lfilter
    return lfilter([a], [1, a - 1], lfilter([a], [1, a - 1], x))
def schreibe(n, L, Rr):
    m = max(abs(L).max(), abs(Rr).max()); x = (np.stack([L, Rr], 1) / m * 24000).astype('<i2')
    with wave.open(n, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(x.tobytes())
D = 21; n = D * SR; t = np.arange(n) / SR
A = []
for s in range(2):
    x = R.standard_normal(n); hauch = tief(x, 160) * 9 + tief(R.standard_normal(n), 520) * 1.6
    A.append(hauch * (0.75 + 0.25 * np.interp(t, np.linspace(0, D, 40), R.random(40))))
def knack(k0, laut, pan, hell):
    d = int(SR * R.uniform(0.004, 0.028)); e = np.exp(-np.arange(d) / (d * 0.18)); q = R.standard_normal(d) * e; q = q - tief(q, hell)
    for s, g in ((0, np.sqrt((1 - pan) / 2)), (1, np.sqrt((1 + pan) / 2))): z = A[s][k0:k0 + d]; z += q[:len(z)] * laut * g
for _ in range(620): knack(int(R.uniform(0, n - 3000)), 0.10 + 0.9 * R.random() ** 6, R.uniform(-0.7, 0.7), R.uniform(600, 2600))
schreibe(os.path.join(ZIEL, 'feuer.wav'), *A)
B = []
for s in range(2): B.append(tief(R.standard_normal(n), 700) * 0.9 - tief(R.standard_normal(n), 90))
for _ in range(1500):
    k0 = int(R.uniform(0, n - 8000)); d = int(SR * R.uniform(0.012, 0.075)); f = R.uniform(420, 1900); tt = np.arange(d) / SR; q = np.sin(2 * np.pi * (f * tt + 0.5 * f * R.uniform(1, 7) * tt ** 2)) * np.sin(np.pi * np.arange(d) / d) ** 2 * R.uniform(0.04, 0.22); pan = R.uniform(-0.8, 0.8)
    B[0][k0:k0 + d] += q * np.sqrt((1 - pan) / 2); B[1][k0:k0 + d] += q * np.sqrt((1 + pan) / 2)
schreibe(os.path.join(ZIEL, 'bach.wav'), *B)
