"""The teacher looks at every photo once (whole, or a random part of it): its embeddings are what the small model learns."""
import sys, os, json, time, random, numpy as np, torch, concurrent.futures as cf
sys.path.insert(0, '/home/user/ml/arbeit'); import tvit
from PIL import Image
Z = '/home/user/ml/oi/bilder/'; W = json.load(open('/home/user/ml/arbeit/wahl.json')); teil = sys.argv[1]; threads = int(sys.argv[2]) if len(sys.argv) > 2 else 4
torch.set_num_threads(threads)
R = random.Random(11 if teil == 'train' else 5); ids = W[teil][:]
if teil == 'train': R.shuffle(ids)
def kasten(i):
    r = random.Random(i)
    if teil != 'train' or r.random() < 0.55: return (0., 0., 1., 1.)
    f, q = r.uniform(0.18, 0.75) ** 0.5, r.uniform(0.8, 1.25); w, h = min(1, f * q), min(1, f / q); x, y = r.uniform(0, 1 - w), r.uniform(0, 1 - h); return (x, y, x + w, y + h)
def lade(i, px=256):
    try: m = Image.open(f'{Z}{teil}/{i}.jpg').convert('RGB')
    except Exception: return None
    b = kasten(i); return np.asarray(m.resize((px, px), Image.BICUBIC, box=(b[0] * m.width, b[1] * m.height, b[2] * m.width, b[3] * m.height)), np.uint8)
if __name__ == '__main__':
    L, t, b = tvit.lehrer(); L.e.to(memory_format=torch.channels_last); aus = f'/home/user/ml/arbeit/lehrer_{teil}'
    E, I, B = [], [], []; t0 = time.time(); N = 32
    with cf.ThreadPoolExecutor(3) as X, torch.inference_mode(), torch.autocast('cpu', torch.bfloat16):
        for a in range(0, len(ids), N):
            P = ids[a:a + N]; M = list(X.map(lade, P)); P, M = zip(*[(p, m) for p, m in zip(P, M) if m is not None]) if any(m is not None for m in M) else ((), ())
            if not P: continue
            x = torch.from_numpy(np.stack(M)).permute(0, 3, 1, 2).float() / 127.5 - 1
            y = torch.nn.functional.normalize(L(x).float(), dim=1); E.append(y.numpy().astype(np.float16)); I += P; B += [kasten(p) for p in P]
            if a // N % 40 == 39:
                print(teil, len(I), round(time.time() - t0), 's', flush=True); np.savez(aus + '.neu.npz', e=np.concatenate(E), i=np.array(I), b=np.array(B, np.float32)); os.replace(aus + '.neu.npz', aus + '.npz')
    np.savez(aus + '.neu.npz', e=np.concatenate(E), i=np.array(I), b=np.array(B, np.float32)); os.replace(aus + '.neu.npz', aus + '.npz'); print('fertig', teil, len(I), round(time.time() - t0), flush=True)
