"""ViTs of big_vision / AugReg (npz, Apache-2.0) as ONNX graphs, built by hand: images in [-1, 1], NHWC."""
import numpy as np, onnx
from onnx import helper as h, numpy_helper as nh, TensorProto as TP

class G:
    def __init__(s, typ=np.float32): s.n, s.i, s.k, s.typ = [], [], 0, typ
    def c(s, a, name=None):
        a = np.asarray(a)
        if a.dtype.kind == 'f': a = a.astype(np.float32)
        name = name or f'c{len(s.i)}'
        s.i.append(nh.from_array(np.ascontiguousarray(a), name)); return name
    def op(s, t, inp, **kw):
        s.k += 1; o = f'{t}_{s.k}'
        s.n.append(h.make_node(t, inp, [o], **kw)); return o
    def mm(s, x, w, b): return s.op('Add', [s.op('MatMul', [x, s.c(w)]), s.c(b)])
    def ln(s, x, sc, b): return s.op('LayerNormalization', [x, s.c(sc), s.c(b)], axis=-1, epsilon=1e-6)
    def mha(s, q, kv, W, H):
        D = W['q'][0].shape[0]
        def teil(x, w, b, perm):
            y = s.mm(x, w.reshape(D, -1), b.reshape(-1))
            return s.op('Transpose', [s.op('Reshape', [y, s.c(np.array([0, -1, H, D // H], np.int64))])], perm=perm)
        Q = teil(q, *W['q'], [0, 2, 1, 3]); K = teil(kv, *W['k'], [0, 2, 3, 1]); V = teil(kv, *W['v'], [0, 2, 1, 3])
        A = s.op('Softmax', [s.op('Mul', [s.op('MatMul', [Q, K]), s.c(np.float32((D // H) ** -0.5))])], axis=-1)
        Y = s.op('Reshape', [s.op('Transpose', [s.op('MatMul', [A, V])], perm=[0, 2, 1, 3]), s.c(np.array([0, -1, D], np.int64))])
        return s.mm(Y, W['o'][0].reshape(D, D), W['o'][1])
    def mlp(s, x, a, b): return s.mm(s.op('Gelu', [s.mm(x, *a)], approximate='tanh'), *b)
    def bau(s, inp, outs, datei):
        g = h.make_graph(s.n, 'vit', inp, [h.make_tensor_value_info(o, TP.FLOAT, None) for o in outs], s.i)
        m = h.make_model(g, opset_imports=[h.make_opsetid('', 20)], ir_version=9)
        onnx.save(m, datei)

def augreg(npz):
    z = np.load(npz); g = lambda k: z[k]
    L = []
    for i in range(12):
        p = f'Transformer/encoderblock_{i}/'; a = p + 'MultiHeadDotProductAttention_1/'
        L.append(dict(ln0=(g(p+'LayerNorm_0/scale'), g(p+'LayerNorm_0/bias')), ln1=(g(p+'LayerNorm_2/scale'), g(p+'LayerNorm_2/bias')),
            at=dict(q=(g(a+'query/kernel'), g(a+'query/bias')), k=(g(a+'key/kernel'), g(a+'key/bias')), v=(g(a+'value/kernel'), g(a+'value/bias')), o=(g(a+'out/kernel'), g(a+'out/bias'))),
            m0=(g(p+'MlpBlock_3/Dense_0/kernel'), g(p+'MlpBlock_3/Dense_0/bias')), m1=(g(p+'MlpBlock_3/Dense_1/kernel'), g(p+'MlpBlock_3/Dense_1/bias'))))
    return dict(E=(g('embedding/kernel'), g('embedding/bias')), cls=g('cls'), pos=g('Transformer/posembed_input/pos_embedding'), L=L,
        norm=(g('Transformer/encoder_norm/scale'), g('Transformer/encoder_norm/bias')), head=(g('head/kernel'), g('head/bias')))

def siglip(npz, teil='img'):
    z = np.load(npz); w = 'params/img/' if teil == 'img' else 'params/txt/'; e = w + ('Transformer/' if teil == 'img' else 'Encoder_0/')
    A = {k: z[k] for k in z.files if k.startswith(w)}
    p = e + 'encoderblock/'; a = p + 'MultiHeadDotProductAttention_0/'
    n = A[p+'LayerNorm_0/scale'].shape[0]
    L = [dict(ln0=(A[p+'LayerNorm_0/scale'][i], A[p+'LayerNorm_0/bias'][i]), ln1=(A[p+'LayerNorm_1/scale'][i], A[p+'LayerNorm_1/bias'][i]),
            at={k: (A[a+v+'/kernel'][i], A[a+v+'/bias'][i]) for k, v in dict(q='query', k='key', v='value', o='out').items()},
            m0=(A[p+'MlpBlock_0/Dense_0/kernel'][i], A[p+'MlpBlock_0/Dense_0/bias'][i]), m1=(A[p+'MlpBlock_0/Dense_1/kernel'][i], A[p+'MlpBlock_0/Dense_1/bias'][i])) for i in range(n)]
    W = dict(L=L, norm=(A[e+'encoder_norm/scale'], A[e+'encoder_norm/bias']), pos=A[w+'pos_embedding'])
    if teil == 'img':
        m = w + 'MAPHead_0/'; ma = m + 'MultiHeadDotProductAttention_0/'
        W.update(E=(A[w+'embedding/kernel'], A[w+'embedding/bias']), cls=None, map=dict(probe=A[m+'probe'], ln=(A[m+'LayerNorm_0/scale'], A[m+'LayerNorm_0/bias']),
            at={k: (A[ma+v+'/kernel'], A[ma+v+'/bias']) for k, v in dict(q='query', k='key', v='value', o='out').items()},
            m0=(A[m+'MlpBlock_0/Dense_0/kernel'], A[m+'MlpBlock_0/Dense_0/bias']), m1=(A[m+'MlpBlock_0/Dense_1/kernel'], A[m+'MlpBlock_0/Dense_1/bias'])))
    else:
        W.update(emb=A[w+'Embed_0/embedding'], head=(A[w+'head/kernel'], A[w+'head/bias']))
    W['t'], W['b'] = z['params/t'], z['params/b']
    return W

def bild_netz(W, H, datei, px, kopf=False):
    """outputs: siglip → [emb]; augreg → [cls, mean of the patches] (after the last norm), with kopf also the logits; always the patch tokens last"""
    g = G(); k, b = W['E']; P = k.shape[0]; D = k.shape[3]
    x = g.op('Transpose', ['bild'], perm=[0, 3, 1, 2])
    x = g.op('Conv', [x, g.c(k.transpose(3, 2, 0, 1)), g.c(b)], kernel_shape=[P, P], strides=[P, P])
    x = g.op('Transpose', [g.op('Reshape', [x, g.c(np.array([0, D, -1], np.int64))])], perm=[0, 2, 1])
    if W['cls'] is not None:
        n = g.op('Shape', ['bild'], start=0, end=1)
        c = g.op('Expand', [g.c(W['cls']), g.op('Concat', [n, g.c(np.array([1, D], np.int64))], axis=0)])
        x = g.op('Concat', [c, x], axis=1)
    x = g.op('Add', [x, g.c(W['pos'])])
    x = bloecke(g, x, W, H)
    if W['cls'] is None:
        m = W['map']; n = g.op('Shape', ['bild'], start=0, end=1)
        q = g.op('Expand', [g.c(m['probe']), g.op('Concat', [n, g.c(np.array([1, D], np.int64))], axis=0)])
        y = g.mha(q, x, m['at'], H)
        y = g.op('Add', [y, g.mlp(g.ln(y, *m['ln']), m['m0'], m['m1'])])
        outs = [g.op('Squeeze', [y, g.c(np.array([1], np.int64))]), x]
    else:
        ax = g.c(np.array([1], np.int64)); a = lambda v: g.c(np.array([v], np.int64))
        cl = g.op('Squeeze', [g.op('Slice', [x, a(0), a(1), ax]), ax]); pa = g.op('Slice', [x, a(1), a(10**6), ax])
        outs = [cl, g.op('ReduceMean', [pa, ax], keepdims=0)] + ([g.mm(cl, *W['head'])] if kopf else []) + [pa]
    g.bau([h.make_tensor_value_info('bild', TP.FLOAT, ['n', px, px, 3])], outs, datei)

def bloecke(g, x, W, H):
    for B in W['L']:
        y = g.ln(x, *B['ln0']); x = g.op('Add', [x, g.mha(y, y, B['at'], H)])
        x = g.op('Add', [x, g.mlp(g.ln(x, *B['ln1']), B['m0'], B['m1'])])
    return g.ln(x, *W['norm'])

def text_netz(W, H, datei):
    g = G(); x = g.op('Add', [g.op('Gather', [g.c(W['emb']), 'text'], axis=0), g.c(W['pos'])])
    x = bloecke(g, x, W, H); a = lambda v: g.c(np.array([v], np.int64)); ax = a(1)
    y = g.op('Squeeze', [g.op('Slice', [x, a(63), a(64), ax]), ax])
    g.bau([h.make_tensor_value_info('text', TP.INT64, ['n', 64])], [g.mm(y, *W['head'])], datei)
