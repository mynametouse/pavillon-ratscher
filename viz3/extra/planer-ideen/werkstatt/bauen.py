import sys; sys.path.insert(0, '/home/user/ml/arbeit')
import vit, os
G = '/home/user/ml/gewichte/'; os.makedirs('/home/user/ml/netze', exist_ok=True); N = '/home/user/ml/netze/'
vit.bild_netz(vit.augreg(G+'ti16_i21k.npz'), 3, N+'ti16.onnx', 224, kopf=True)
vit.bild_netz(vit.augreg(G+'s16_i21k.npz'), 6, N+'s16.onnx', 224, kopf=True)
W = vit.siglip(G+'siglip2_b16_256.npz', 'img'); print('t', W['t'], 'b', W['b'])
vit.bild_netz(W, 12, N+'lehrer.onnx', 256)
vit.text_netz(vit.siglip(G+'siglip2_b16_256.npz', 'txt'), 12, N+'text.onnx')
print({f: os.path.getsize(N+f)//10**6 for f in os.listdir(N)})
