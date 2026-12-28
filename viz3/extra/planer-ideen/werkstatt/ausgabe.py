"""The small model as files for the browser. python ausgabe.py <checkpoint> <folder>
auge-<hash>.onnx (int8: a picture → its vector, and what each patch adds to it), worte-<hash>.bin (the sentences as Int8), liste.json"""
import sys, json, os, hashlib, numpy as np, onnx, onnxruntime as ort
sys.path.insert(0, '/home/user/ml/arbeit'); from vit import G, bloecke, h, TP
def gewichte(S):
    n = lambda k: S[k].astype(np.float32); D = S['v.cls'].shape[-1]; L = []
    lin = lambda p: (n(p + '.weight').T, n(p + '.bias')); ln = lambda p: (n(p + '.weight'), n(p + '.bias'))
    for i in range(12):
        p = f'v.b.{i}.'; L.append(dict(ln0=ln(p + 'n0'), ln1=ln(p + 'n1'), at={k: lin(p + 'at.' + k) for k in 'qkvo'}, m0=lin(p + 'm.a'), m1=lin(p + 'm.b')))
    return dict(E=(n('v.e.weight'), n('v.e.bias')), cls=n('v.cls'), pos=n('v.pos'), L=L, norm=ln('v.norm'), k=lin('k')), D
def netz(S, datei):
    W, D = gewichte(S); g = G(); a = lambda v: g.c(np.array([v], np.int64)); ax = a(1)
    x = g.op('Conv', ['bild', g.c(W['E'][0]), g.c(W['E'][1])], kernel_shape=[16, 16], strides=[16, 16])
    x = g.op('Transpose', [g.op('Reshape', [x, g.c(np.array([0, D, -1], np.int64))])], perm=[0, 2, 1])
    c = g.op('Expand', [g.c(W['cls']), g.op('Concat', [g.op('Shape', ['bild'], start=0, end=1), g.c(np.array([1, D], np.int64))], axis=0)])
    x = bloecke(g, g.op('Add', [g.op('Concat', [c, x], axis=1), g.c(W['pos'])]), W, D // 64)
    cl = g.op('Squeeze', [g.op('Slice', [x, a(0), a(1), ax]), ax]); pa = g.op('Slice', [x, a(1), a(10**6), ax]); k, b = W['k']
    P = g.op('Mul', [g.op('MatMul', [pa, g.c(k[D:])]), g.c(np.float32(1 / 196))])           # what each patch adds …
    u = g.op('Add', [g.op('Add', [g.op('MatMul', [cl, g.c(k[:D])]), g.op('ReduceSum', [P, ax], keepdims=0)]), g.c(b)])   # … to the sum of all
    l = g.op('ReduceL2', [u, g.c(np.array([-1], np.int64))], keepdims=1)
    g.n += [h.make_node('Div', [u, l], ['e']), h.make_node('Div', [P, g.op('Unsqueeze', [l, ax])], ['p'])]
    g.bau([h.make_tensor_value_info('bild', TP.FLOAT, ['n', 3, 224, 224])], ['e', 'p'], datei)
def packe(ein, aus, ab=4000):
    """weights as int8, one scale per row or column of what they lead to; unpacked when the browser starts the net (session.disable_quant_qdq folds them back to float)"""
    m = onnx.load(ein); g = m.graph; I = {i.name: i for i in g.initializer}; nutzt = {}
    for n in g.node:
        for j, i in enumerate(n.input):
            if i in I: nutzt.setdefault(i, []).append((n.op_type, j))
    vorn = []
    for name, w in nutzt.items():
        a = onnx.numpy_helper.to_array(I[name])
        if a.dtype != np.float32 or a.size < ab or w[0][0] not in ('MatMul', 'Conv'): continue
        ax = 0 if w[0][0] == 'Conv' else a.ndim - 1; q = np.moveaxis(a, ax, -1); f = np.abs(q).reshape(-1, q.shape[-1]).max(0)
        # (the scale that loses least: a few large weights may be cut)
        best = None
        for k in (1., .9, .8, .7):
            s = np.maximum(f * k, 1e-9) / 127; r = np.clip(np.round(q / s), -127, 127); e = ((r * s - q) ** 2).reshape(-1, q.shape[-1]).sum(0)
            if best is None: best = [s.copy(), e.copy()]
            else: b = e < best[1]; best[0][b] = s[b]; best[1][b] = e[b]
        s = best[0].astype(np.float32); r = np.moveaxis(np.clip(np.round(q / s), -127, 127).astype(np.int8), -1, ax)
        g.initializer.remove(I[name]); g.initializer.extend([onnx.numpy_helper.from_array(np.ascontiguousarray(r), name + '_q'), onnx.numpy_helper.from_array(s, name + '_s')])
        vorn.append(h.make_node('DequantizeLinear', [name + '_q', name + '_s'], [name], axis=ax))
    alt = list(g.node); del g.node[:]; g.node.extend(vorn + alt); onnx.save(m, aus)
def lauf(datei, X, N=32):
    o = ort.SessionOptions(); o.intra_op_num_threads = 2; o.add_session_config_entry('session.disable_quant_qdq', '1'); s = ort.InferenceSession(datei, o, providers=['CPUExecutionProvider']); return np.concatenate([s.run(['e'], {'bild': X[a:a + N].transpose(0, 3, 1, 2).astype(np.float32) / 127.5 - 1})[0] for a in range(0, len(X), N)])
# ---- the sentences ----
# how sure is sure: eichen4.py writes eichung.json (shared weights, an offset for every concept)
def worte(datei):
    T = np.load('/home/user/ml/arbeit/texte.npz'); v = T['v'].astype(np.float32); f = np.abs(v).max(1) / 127; q = np.clip(np.round(v / f[:, None]), -127, 127).astype(np.int8); ids = [str(x) for x in T['id']]
    K = dict(id=ids, von=[int(x) for x in T['k']], f=[round(float(x), 7) for x in f], **{k: v for k, v in json.load(open('/home/user/ml/arbeit/eichung.json')).items()})
    b = json.dumps(K, separators=(',', ':')).encode(); b += b' ' * (-(len(b) + 4) % 4); open(datei, 'wb').write(len(b).to_bytes(4, 'little') + b + q.tobytes())
    print('Sätze', len(v), 'Fehler', np.abs(q * f[:, None] - v).max().round(5), os.path.getsize(datei)); return K
def name(pfad, was, art): return f"{was}-{hashlib.sha256(open(pfad, 'rb').read()).hexdigest()[:8]}.{art}"
if __name__ == '__main__':
    ck, ziel = sys.argv[1], sys.argv[2]; os.makedirs(ziel, exist_ok=True); D = '/home/user/ml/'; t = D + 'aus_t/'; os.makedirs(t, exist_ok=True)
    S = np.load(ck); netz({k: S[k] for k in S.files}, t + 'auge.onnx'); packe(t + 'auge.onnx', t + 'auge_i8.onnx')
    X = np.load(D + 'oi/px_val.npy', mmap_mode='r')[:256]; a, b = lauf(t + 'auge.onnx', X), lauf(t + 'auge_i8.onnx', X)
    V = np.load(D + 'arbeit/texte.npz')['v']; za, zb = 112.9 * a @ V.T, 112.9 * b @ V.T
    print('int8 gegen float: Kosinus', (a * b).sum(1).mean().round(4), 'Logit-Abstand', np.abs(za - zb).mean().round(3), 'groß:', [round(os.path.getsize(t + f) / 1e6, 2) for f in ('auge.onnx', 'auge_i8.onnx')])
    worte(t + 'worte.bin')
    if len(sys.argv) > 3:   # only the sentences
        L = json.load(open(os.path.join(ziel, 'liste.json'))); n = name(t + 'worte.bin', 'worte', 'bin'); [os.remove(os.path.join(ziel, x)) for x in os.listdir(ziel) if x.startswith('worte-')]; open(os.path.join(ziel, n), 'wb').write(open(t + 'worte.bin', 'rb').read()); L['worte'] = dict(datei=n, mb=round(os.path.getsize(t + 'worte.bin') / 1e6, 2)); json.dump(L, open(os.path.join(ziel, 'liste.json'), 'w'), indent=1); print(L); sys.exit()
    packe(D + 'netze/antippen.onnx', t + 'schere_i8.onnx')
    o = ort.SessionOptions(); o.add_session_config_entry('session.disable_quant_qdq', '1'); R = np.random.default_rng(2); x = np.kron(R.random((1, 16, 16, 4)), np.ones((1, 32, 32, 1))).astype('f'); x[..., 3] = 0; x[0, 250:260, 250:260, 3] = 1
    x[..., :3] = np.asarray(__import__('PIL.Image', fromlist=['Image']).fromarray(np.asarray(X[3])).resize((512, 512)), 'f') / 255
    m = [ort.InferenceSession(f, o, providers=['CPUExecutionProvider']).run(None, {'bild': x})[0].reshape(512, 512) for f in (D + 'netze/antippen.onnx', t + 'schere_i8.onnx')]
    print('Schere: größter Abstand', np.abs(m[0] - m[1]).max().round(3), 'mittlerer', np.abs(m[0] - m[1]).mean().round(4), 'Fläche', (m[0] > .5).mean().round(3), (m[1] > .5).mean().round(3), 'groß', round(os.path.getsize(t + 'schere_i8.onnx') / 1e6, 2))
    L = {}
    for was, f, art, q in (('auge', 'auge_i8.onnx', 'onnx', dict(kante=224)), ('worte', 'worte.bin', 'bin', {}), ('schere', 'schere_i8.onnx', 'onnx', {})):
        n = name(t + f, was, art); [os.remove(os.path.join(ziel, x)) for x in os.listdir(ziel) if x.startswith(was + '-')]; open(os.path.join(ziel, n), 'wb').write(open(t + f, 'rb').read()); L[was] = dict(datei=n, mb=round(os.path.getsize(t + f) / 1e6, 2), **q)
    json.dump(L, open(os.path.join(ziel, 'liste.json'), 'w'), indent=1); print(L)
