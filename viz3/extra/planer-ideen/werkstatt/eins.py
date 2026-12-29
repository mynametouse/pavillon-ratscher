import sys, json, numpy as np, onnxruntime as ort
from PIL import Image
D='/home/user/ml/'; TX=np.load(D+'arbeit/texte.npz'); V,K,N=TX['v'],TX['k'],list(TX['id'])
o=ort.SessionOptions(); o.intra_op_num_threads=2
if len(sys.argv)>2: o.add_session_config_entry('session.disable_quant_qdq','1')
S=ort.InferenceSession(D+'aus_t/auge_i8.onnx',o,providers=['CPUExecutionProvider'])
im=Image.open(sys.argv[1]).convert('RGB'); x=np.asarray(im.resize((224,224),Image.BILINEAR),'f').transpose(2,0,1)[None]/127.5-1
e,p=S.run(None,{'bild':x}); z=112.9*e@V.T-16.77; C=np.array([z[0,K==c].max() for c in range(len(N))]); q=np.argsort(-C)[:14]; print(' '.join(f'{N[c]} {C[c]:.1f}' for c in q)); print(np.linalg.norm(e), e[0,:5].round(4), 'erste Pixel', x[0,:,0,0].round(3))
