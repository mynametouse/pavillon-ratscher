"""Text vectors of the concepts (mean of a few sentence frames), from the teacher's text part."""
import json, sys, numpy as np, onnxruntime as ort, sentencepiece as spm
sp = spm.SentencePieceProcessor(model_file='/home/user/ml/gewichte/gemma_tokenizer.model')
def tok(s):
    t = sp.encode(s.lower())[:63] + [1]; return t + [0] * (64 - len(t))
S = ort.InferenceSession('/home/user/ml/netze/text.onnx', providers=['CPUExecutionProvider'])
def vek(L):
    A = []
    for a in range(0, len(L), 32):
        y = S.run(None, {S.get_inputs()[0].name: np.array([tok(s) for s in L[a:a + 32]], np.int64)})[0]; A.append(y / np.linalg.norm(y, axis=1, keepdims=True))
    return np.concatenate(A)
RAHMEN = ['{}', 'a photo of {}', 'this is a photo of {}.']
if __name__ == '__main__':
    B = json.load(open('/home/user/ml/arbeit/begriffe.json')); L, W = [], []
    for k, b in enumerate(B):
        for s in b['en']:
            for r in RAHMEN: L.append(r.format(s)); W.append(k)
    V = vek(L); W = np.array(W)
    # one vector per sentence (mean of its frames): a concept's score is the best of its sentences
    T, Z = [], []
    n = len(RAHMEN)
    for a in range(0, len(L), n):
        v = V[a:a + n].mean(0); T.append(v / np.linalg.norm(v)); Z.append(W[a])
    np.savez('/home/user/ml/arbeit/texte.npz', v=np.array(T, np.float32), k=np.array(Z), id=np.array([b['id'] for b in B]))
    print(np.array(T).shape)
