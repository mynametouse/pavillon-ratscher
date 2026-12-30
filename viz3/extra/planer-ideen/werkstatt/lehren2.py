"""A second look of the teacher at every photo it learns from: another part of it (or the whole, where the first look was a part). Writes oi/px_train2.npy (224, for the small model) beside arbeit/lehrer_train2.npz"""
import sys, os, json, time, random, numpy as np, torch, concurrent.futures as cf
sys.path.insert(0, '/home/user/ml/arbeit'); import tvit
from PIL import Image
Z = '/home/user/ml/oi/bilder/train/'; torch.set_num_threads(int(sys.argv[1]) if len(sys.argv) > 1 else 4)
ids = json.load(open('/home/user/ml/oi/px_train.json'))
def kasten(i):
    ganz = random.Random(i).random() < 0.55   # (as lehren.py: was the first look the whole?)
    r = random.Random(i + 'b')
    if not ganz and r.random() < 0.6: return (0., 0., 1., 1.)
    f, q = r.uniform(0.1, 0.6) ** 0.5, r.uniform(0.8, 1.25); w, h = min(1, f * q), min(1, f / q); x, y = r.uniform(0, 1 - w), r.uniform(0, 1 - h); return (x, y, x + w, y + h)
def lade(i):
    m = Image.open(f'{Z}{i}.jpg').convert('RGB'); b = kasten(i); K = (b[0] * m.width, b[1] * m.height, b[2] * m.width, b[3] * m.height)
    return np.asarray(m.resize((256, 256), Image.BICUBIC, box=K), np.uint8), np.asarray(m.resize((224, 224), Image.BICUBIC, box=K), np.uint8)
if __name__ == '__main__':
    aus = '/home/user/ml/arbeit/lehrer_train2'; px = '/home/user/ml/oi/px_train2.npy'; E = np.zeros((len(ids), 768), np.float16); da = 0
    if os.path.exists(aus + '.npz') and os.path.exists(px): z = np.load(aus + '.npz'); da = len(z['i']); E[:da] = z['e']; A = np.lib.format.open_memmap(px, 'r+')
    else: A = np.lib.format.open_memmap(px, 'w+', np.uint8, (len(ids), 224, 224, 3))
    L, t, b = tvit.lehrer(); L.e.to(memory_format=torch.channels_last); t0 = time.time(); N = 32
    with cf.ThreadPoolExecutor(2) as X, torch.inference_mode(), torch.autocast('cpu', torch.bfloat16):
        for a in range(da, len(ids), N):
            M = list(X.map(lade, ids[a:a + N])); x = torch.from_numpy(np.stack([m[0] for m in M])).permute(0, 3, 1, 2).float() / 127.5 - 1
            E[a:a + len(M)] = torch.nn.functional.normalize(L(x).float(), dim=1).numpy().astype(np.float16); A[a:a + len(M)] = np.stack([m[1] for m in M]); n = a + len(M)
            if (a - da) // N % 40 == 39 or n == len(ids):
                A.flush(); np.savez(aus + '.neu.npz', e=E[:n], i=np.array(ids[:n])); os.replace(aus + '.neu.npz', aus + '.npz'); print(n, round(time.time() - t0), 's', flush=True)
    print('fertig', flush=True)
