import numpy as np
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

