"""would more looks help the small model? the same looks mirrored, and the windows of „where" """
import sys, json, time, numpy as np, torch, concurrent.futures as cf
NZ=int(sys.argv[1]); sys.argv=['x','ti','0','4']; sys.path.insert(0,'/home/user/ml/arbeit'); import lernen
from PIL import Image
D='/home/user/ml/'; torch.set_num_threads(4); S=lernen.Klein(); S.load_state_dict(torch.load(D+'arbeit/klein_ti.pt')); S.eval(); t0=time.time()
Q=np.load(D+'arbeit/eichen_klein.npz'); J=[str(i) for i in Q['i']][:NZ]; wo={str(i):t for t in ('val','test') for i in Q['i_'+t]}
F=[(0,0,1,1),(0,0,.62,.62),(.38,0,1,.62),(0,.38,.62,1),(.38,.38,1,1),(.19,.19,.81,.81)]
W=[]
for s,n in ((.5,3),(.33,5)):
    for j in range(n):
        for i in range(n): W.append((i/(n-1)*(1-s),j/(n-1)*(1-s),i/(n-1)*(1-s)+s,j/(n-1)*(1-s)+s))
def lade(i):
    m=Image.open(f'{D}oi/bilder/{wo[i]}/{i}.jpg').convert('RGB'); m.thumbnail((768,768)); f=lambda K: np.stack([np.asarray(m.resize((224,224),Image.BILINEAR,box=(a*m.width,b*m.height,c*m.width,d*m.height)),np.uint8) for a,b,c,d in K]); return np.concatenate([f(F)[:,:,::-1],f(W)])
L=[]
with cf.ThreadPoolExecutor(3) as X, torch.inference_mode(), torch.autocast('cpu',torch.bfloat16):
    for a in range(0,len(J),6):
        k=np.concatenate(list(X.map(lade,J[a:a+6]))); L.append(S(torch.from_numpy(k).permute(0,3,1,2).float()/127.5-1).float().numpy().reshape(-1,len(F)+len(W),768).astype('f2'))
        if a%60==0: print(a,round(time.time()-t0),'s',flush=True)
np.savez(D+'arbeit/eichen_mehr.npz',e=np.concatenate(L)); print('fertig',round(time.time()-t0),'s')
