"""The sentences of the patterns for the eye: they join worte-<hash>.bin as „m:<id>“ (what we have no pattern of: „m:-<id>“), all at once; the concepts stay as they are.
   node packen.mjs /tmp/muster.json --looks && python worte.py <folder blick/> /tmp/muster.json
Every sentence is a vector of the same space as the pictures (the text part of SigLIP 2, as for the concepts: ../texte.py)."""
import sys, os, json, hashlib, numpy as np
sys.path.insert(0, '/home/user/ml/arbeit'); import texte
ordner, buch = sys.argv[1], json.load(open(sys.argv[2])); L = json.load(open(os.path.join(ordner, 'liste.json'))); alt = os.path.join(ordner, L['worte']['datei'])
b = open(alt, 'rb').read(); n = int.from_bytes(b[:4], 'little'); K = json.loads(b[4:4 + n]); q = np.frombuffer(b[4 + n:], np.int8).reshape(-1, 768)
# what an earlier book left
da = [i for i, k in enumerate(K['id']) if not k.startswith('m:')]; zeilen = [j for j, k in enumerate(K['von']) if k in set(da)]
assert da == list(range(len(da))) and zeilen == list(range(len(zeilen)))
q = q[:len(zeilen)]; K['von'] = K['von'][:len(zeilen)]; K['f'] = K['f'][:len(zeilen)]; K['id'] = K['id'][:len(da)]; K['mehr'] = K['mehr'][:len(da)]; K['eng']['mehr'] = K['eng']['mehr'][:len(da)]
S = {**{m['id']: m['looks'] for m in buch['muster'] if 'looks' in m}, **buch['keins']}; r = len(texte.RAHMEN); neu = []
for k, s in S.items():
    V = texte.vek([f.format(t) for t in s.split('|') for f in texte.RAHMEN]); v = np.stack([V[a:a + r].mean(0) for a in range(0, len(V), r)]).astype(np.float32); v /= np.linalg.norm(v, axis=1, keepdims=True); f = np.abs(v).max(1) / 127
    K['von'] += [len(K['id'])] * len(v); K['id'].append('m:' + k); K['f'] += [round(float(x), 7) for x in f]; neu.append(np.clip(np.round(v / f[:, None]), -127, 127).astype(np.int8))
k = json.dumps(K, separators=(',', ':')).encode(); k += b' ' * (-(len(k) + 4) % 4); aus = len(k).to_bytes(4, 'little') + k + q.tobytes() + np.concatenate(neu).tobytes()
name = f'worte-{hashlib.sha256(aus).hexdigest()[:8]}.bin'
if name != L['worte']['datei']: open(os.path.join(ordner, name), 'wb').write(aus); os.remove(alt); L['worte'] = dict(datei=name, mb=round(len(aus) / 1e6, 2)); json.dump(L, open(os.path.join(ordner, 'liste.json'), 'w'), indent=1)
print(len(da), 'concepts and', len(S), 'patterns,', len(K['von']), 'sentences', name, len(aus))
