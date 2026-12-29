"""Does the hand-built teacher understand gardens? Average precision per concept against the human labels of Open Images (val)."""
import numpy as np, pickle, json, sys
teil = sys.argv[1] if len(sys.argv) > 1 else 'val'
E = np.load(f'/home/user/ml/arbeit/lehrer_{teil}.npz'); e = E['e'].astype(np.float32); ids = list(E['i']); T = np.load('/home/user/ml/arbeit/texte.npz')
S = e @ T['v'].T; k = T['k']; names = list(T['id']); C = np.stack([S[:, k == c].max(1) for c in range(len(names))], 1)
L = pickle.load(open('/home/user/ml/arbeit/labels.pkl', 'rb')); lab = L[teil]
PAAR = {'pergola': 'Pergola', 'pavillon': 'Gazebo', 'gewaechshaus': 'Greenhouse', 'baumhaus': 'Tree house', 'haengematte': 'Hammock', 'schaukel': 'Swing (Seat)', 'pool': 'Swimming pool', 'teich': 'Pond', 'brunnen': 'Fountain', 'grill': 'Barbecue grill', 'feuerstelle': 'Campfire', 'liege': 'Sunlounger', 'schirm': 'Umbrella', 'lavendel': 'Lavender (Plant)', 'hortensie': 'Hydrangea', 'rose': 'Rose', 'sonnenblume': 'Sunflower', 'tulpe': 'Tulip', 'narzisse': 'Daffodil', 'sukkulente': 'Succulent plant', 'palme': 'Palm tree', 'farn': 'Fern', 'magnolie': 'Magnolia', 'bambus': 'Bamboo', 'steinmauer': 'Stone wall', 'hecke': 'Hedge', 'holzzaun': 'Picket fence', 'vogelhaus': 'Birdhouse', 'trampolin': 'Trampoline', 'spielturm': 'Playground', 'skulptur': 'Statue', 'laterne': 'Lantern', 'kerze': 'Candle', 'bank': 'Bench', 'holzdeck': 'Deck (Building)', 'kies': 'Gravel', 'rasen': 'Lawn', 'kuebel': 'Flowerpot', 'gemuesebeet': 'Vegetable', 'kuerbis': 'Pumpkin', 'erdbeere': 'Strawberry', 'tomate': 'Tomato', 'blumenwiese': 'Wildflower', 'holzlager': 'Firewood', 'bruecke': 'Humpback bridge', 'gartentor': 'Gate', 'naturstein': 'Flagstone', 'klinker': 'Cobblestone', 'sauna': 'Sauna', 'badezuber': 'Hot tub'}
r = []
def ap(s, y):
    o = np.argsort(-s); y = y[o]; p = np.cumsum(y) / (np.arange(len(y)) + 1); return (p * y).sum() / max(1, y.sum())
from collections import defaultdict
P_, N_ = defaultdict(set), defaultdict(set)
for i in ids:
    for c in lab[i][0]: P_[c].add(i)
    for c in lab[i][1]: N_[c].add(i)
for a, b in PAAR.items():
    pos, neg = P_[b], N_[b]; i = [n for n, x in enumerate(ids) if x in pos or x in neg]; y = np.array([ids[n] in pos for n in i], float)
    if len(pos) < 3 or not len(neg): r.append((a, b, None, len(pos), len(i))); continue
    r.append((a, b, ap(C[i, names.index(a)], y), int(y.sum()), len(y)))
for x in r: print(f'{x[0]:14s}{x[1]:20s}', '-' if x[2] is None else f'{x[2]:.2f}', f'{x[3]}/{x[4]}', end='   ' if r.index(x) % 2 == 0 else '\n')
v = [x[2] for x in r if x[2] is not None]; print('\nmean AP', round(float(np.mean(v)), 3), 'over', len(v))
z = 112.9 * C - 16.77; print('logit quantiles of the best concept', np.quantile(z.max(1), [.05, .25, .5, .75, .95]).round(2))
