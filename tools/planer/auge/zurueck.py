# step 4, python tools/planer/auge/zurueck.py: the windows kept back from the lesson, for messen.mjs: pruef.json (houses in metres, a plot round the home) and pruef.bin (per window: photo 384² RGB, known maps 3 × 192², labels 192², streets 192²)
import json, math, numpy as np
from PIL import Image, ImageDraw
from lehren import orte, px, flaeche, D, M
X, Y, K, ID = np.load(D + 'x.npy', mmap_mode='r'), np.load(D + 'y2.npy', mmap_mode='r'), np.load(D + 'k.npy', mmap_mode='r'), np.load(D + 'id2.npy'); F = {f['id']: f for f in orte()}; aus = []
inh = lambda P: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(P, P[1:] + P[:1]))) / 2
with open(D + 'pruef.bin', 'wb') as z:
    for i in range(5, len(ID), 13):
        f = F[ID[i]]; H = [h['P'] for h in f['haus']]; mit = [(math.hypot(sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)), P) for P in H if inh(P) > 55]
        if not mit: continue
        m, P = min(mit, key=lambda t: t[0])
        if m > 25: continue
        c = (sum(p[0] for p in P) / len(P), sum(p[1] for p in P) / len(P)); e = max(zip(P, P[1:] + P[:1]), key=lambda t: math.hypot(t[1][0] - t[0][0], t[1][1] - t[0][1])); w = math.atan2(e[1][1] - e[0][1], e[1][0] - e[0][0]); co, si = math.cos(w), math.sin(w)
        G = [(c[0] + co * u - si * v, c[1] + si * u + co * v) for u, v in ((-17, -17), (17, -17), (17, 17), (-17, 17))]
        if any(abs(v) > 46 for p in G for v in p): continue
        s = Image.new('L', (M, M)); d = ImageDraw.Draw(s)
        for q in f['karte']:
            if q['t'] == 'weg' and q.get('L'): d.line(px(q['L']), fill=1, width=int(2 * ((q.get('b') or 3) + 2)))
            elif q['t'] == 'weg' and q.get('P'): d.polygon(px(q['P']), fill=1)
        aus.append({'id': f['id'], 'land': f['land'], 'grenze': [[round(v, 2) for v in p] for p in G], 'haeuser': H, 'klein': [k for k, h in enumerate(H) if 7 < inh(h) < 60 and all(abs((p[0] - c[0]) * co + (p[1] - c[1]) * si) < 17 and abs((p[1] - c[1]) * co - (p[0] - c[0]) * si) < 17 for p in h)]})
        z.write(np.array(X[i]).tobytes()); z.write(np.array(K[i]).tobytes()); z.write(np.array(Y[i]).tobytes()); z.write(np.asarray(s).tobytes())
json.dump(aus, open(D + 'pruef.json', 'w')); print(len(aus), 'windows', sum(len(a['klein']) for a in aus), 'small houses', {l: sum(a['land'] == l for a in aus) for l in ('SN', 'BY', 'TH', 'MV', 'SL', 'BB', 'BE')})
