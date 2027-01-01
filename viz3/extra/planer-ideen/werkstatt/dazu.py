"""One more concept for the finished small model: its sentences join worte-<hash>.bin, the eye stays as it is.   python dazu.py <folder blick/> <id> <offset> "sentence|sentence|…"
The offset says how sure is sure (0 = as an average concept). altglas (31 Dec 2026): -0.3. A greenhouse of old windows then gets .83 to .87 with six looks; of 1,500 photos nobody trained with
two have it on (a terrace of old windows, a weathered wooden house), of 8,442 with one look eleven (it also has to be surer than greenhouse, shed, tea house and pavilion: id_sicht.js)."""
import sys, os, json, hashlib, numpy as np
sys.path.insert(0, '/home/user/ml/arbeit'); import texte
ordner, neu, versatz, saetze = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4].split('|')
L = json.load(open(os.path.join(ordner, 'liste.json'))); alt = os.path.join(ordner, L['worte']['datei']); b = open(alt, 'rb').read(); n = int.from_bytes(b[:4], 'little'); K = json.loads(b[4:4 + n]); q = np.frombuffer(b[4 + n:], np.int8).reshape(-1, 768)
if neu in K['id']: sys.exit(f'{neu} is in it already')
r = len(texte.RAHMEN); V = texte.vek([f.format(s) for s in saetze for f in texte.RAHMEN]); v = np.stack([V[a:a + r].mean(0) for a in range(0, len(V), r)]).astype(np.float32); v /= np.linalg.norm(v, axis=1, keepdims=True); f = np.abs(v).max(1) / 127
K['von'] += [len(K['id'])] * len(v); K['id'].append(neu); K['f'] += [round(float(x), 7) for x in f]; K['mehr'].append(versatz); K['eng']['mehr'].append(versatz)
k = json.dumps(K, separators=(',', ':')).encode(); k += b' ' * (-(len(k) + 4) % 4); aus = len(k).to_bytes(4, 'little') + k + q.tobytes() + np.clip(np.round(v / f[:, None]), -127, 127).astype(np.int8).tobytes()
name = f'worte-{hashlib.sha256(aus).hexdigest()[:8]}.bin'; open(os.path.join(ordner, name), 'wb').write(aus); L['worte'] = dict(datei=name, mb=round(len(aus) / 1e6, 2)); json.dump(L, open(os.path.join(ordner, 'liste.json'), 'w'), indent=1); os.remove(alt)
print(len(K['id']), 'concepts', len(K['von']), 'sentences', name, len(aus))
