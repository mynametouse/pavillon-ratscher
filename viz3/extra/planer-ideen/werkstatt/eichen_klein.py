"""the small model's own vectors for the same looks as eichen_daten.py, and for every photo of val and test as a whole"""
import sys, json, time, numpy as np, torch, concurrent.futures as cf
sys.argv=['x','ti','0','4']; sys.path.insert(0,'/home/user/ml/arbeit'); import lernen
from PIL import Image
D='/home/user/ml/'; torch.set_num_threads(4); S=lernen.Klein(); S.load_state_dict(torch.load(D+'arbeit/klein_ti.pt')); S.eval(); t0=time.time(); O={}
for teil in ('val','test'):
    A,n,E,ids=lernen.daten(teil); O['g_'+teil]=lernen.lauf(S,A,n).numpy().astype('f2'); O['t_'+teil]=E.numpy().astype('f2'); O['i_'+teil]=np.array(ids); print(teil,len(ids),round(time.time()-t0),'s',flush=True)
z=np.load(D+'arbeit/eichen.npz'); J=[str(i) for i in z['i']]; wo={str(i):t for t in ('val','test') for i in O['i_'+t]}
TEILE=[(0,0,1,1),(0,0,.62,.62),(.38,0,1,.62),(0,.38,.62,1),(.38,.38,1,1),(.19,.19,.81,.81)]
def lade(i):
    m=Image.open(f'{D}oi/bilder/{wo[i]}/{i}.jpg').convert('RGB'); m.thumbnail((768,768)); return np.stack([np.asarray(m.resize((224,224),Image.BILINEAR,box=(a*m.width,b*m.height,c*m.width,d*m.height)),np.uint8) for a,b,c,d in TEILE])
L=[]
with cf.ThreadPoolExecutor(3) as X, torch.inference_mode(), torch.autocast('cpu',torch.bfloat16):
    for a in range(0,len(J),12):
        k=np.concatenate(list(X.map(lade,J[a:a+12]))); L.append(S(torch.from_numpy(k).permute(0,3,1,2).float()/127.5-1).float().numpy().reshape(-1,6,768).astype('f2'))
O['e']=np.concatenate(L); O['i']=np.array(J); np.savez(D+'arbeit/eichen_klein.npz',**O); print('fertig',len(J),round(time.time()-t0),'s')
