"""The photos as the small model sees them (224 x 224, the same part the teacher saw), one file for all: decoding once instead of in every round."""
import sys, json, random, numpy as np, concurrent.futures as cf, os, time
from PIL import Image
teil = sys.argv[1]; W = json.load(open('/home/user/ml/arbeit/wahl.json')); R = random.Random(11 if teil == 'train' else 5); ids = W[teil][:]
if teil == 'train': R.shuffle(ids)
Z = '/home/user/ml/oi/bilder/'; ids = [i for i in ids if os.path.exists(f'{Z}{teil}/{i}.jpg')]
def kasten(i):
    r = random.Random(i)
    if teil != 'train' or r.random() < 0.55: return (0., 0., 1., 1.)
    f, q = r.uniform(0.18, 0.75) ** 0.5, r.uniform(0.8, 1.25); w, h = min(1, f * q), min(1, f / q); x, y = r.uniform(0, 1 - w), r.uniform(0, 1 - h); return (x, y, x + w, y + h)
def eins(a):
    A = np.lib.format.open_memmap(ziel, 'r+')
    for n in range(a, min(a + 256, len(ids))):
        try:
            m = Image.open(f'{Z}{teil}/{ids[n]}.jpg').convert('RGB'); b = kasten(ids[n]); A[n] = np.asarray(m.resize((224, 224), Image.BICUBIC, box=(b[0] * m.width, b[1] * m.height, b[2] * m.width, b[3] * m.height)), np.uint8)
        except Exception as e: print('kaputt', ids[n])
if __name__ == '__main__':
    t = time.time(); ziel = f'/home/user/ml/oi/px_{teil}.npy'; np.lib.format.open_memmap(ziel, 'w+', np.uint8, (len(ids), 224, 224, 3)).flush()
    json.dump(ids, open(f'/home/user/ml/oi/px_{teil}.json', 'w'))
    with cf.ProcessPoolExecutor(3) as X: list(X.map(eins, range(0, len(ids), 256)))
    print(teil, len(ids), round(time.time() - t), 's')
