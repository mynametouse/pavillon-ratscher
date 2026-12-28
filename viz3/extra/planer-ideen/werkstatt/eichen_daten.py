"""six looks of the large and of the small model at the same garden photos: what their judgements are set against each other with (eichen.py)"""
import sys, json, time, numpy as np, torch, torch.nn.functional as F
sys.path.insert(0,'/home/user/ml/arbeit'); import tvit
from PIL import Image
import concurrent.futures as cf
torch.set_num_threads(4); D='/home/user/ml/'; TX=np.load(D+'arbeit/texte.npz'); V,K,N=torch.from_numpy(TX['v']),torch.from_numpy(TX['k'].astype('i8')),list(TX['id']); B={b['id']:b for b in json.load(open(D+'arbeit/begriffe.json'))}
GART=[i for i,n in enumerate(N) if B[n]['g'] in ('bau','sitzen','licht','wasser','boden','grenze','beet','kind','deko')]
L=[]
for teil in ('val','test'):
    z=np.load(D+f'arbeit/lehrer_{teil}.npz'); e=torch.from_numpy(z['e'].astype('f')); s=112.9*e@V.T-16.77; C=torch.stack([s[:,K==c].max(1).values for c in range(len(N))],1); o=C[:,GART].max(1).values-C[:,[i for i,n in enumerate(N) if B[n]['g']=='sonst']].max(1).values
    L+=[(float(o[i]),teil,str(z['i'][i])) for i in range(len(z['i']))]
L=sorted(L,reverse=True)[:4200]; np.random.default_rng(4).shuffle(L); L=[(t,i) for _,t,i in L][:int(sys.argv[1])]; print(len(L),'Fotos',flush=True)
TEILE=[(0,0,1,1),(0,0,.62,.62),(.38,0,1,.62),(0,.38,.62,1),(.38,.38,1,1),(.19,.19,.81,.81)]
def lade(q):
    m=Image.open(f'{D}oi/bilder/{q[0]}/{q[1]}.jpg').convert('RGB'); m.thumbnail((768,768)); return [np.stack([np.asarray(m.resize((p,p),f,box=(a*m.width,b*m.height,c*m.width,d*m.height)),np.uint8) for a,b,c,d in TEILE]) for p,f in ((256,Image.BICUBIC),(224,Image.BILINEAR))]
NZ=int(sys.argv[1]); sys.argv=['x','ti','0','4']; import lernen
M,_,_=tvit.lehrer(); S=lernen.Klein(); S.load_state_dict(torch.load(D+'arbeit/klein_ti.pt')); S.eval()
def werte(e): s=112.9*F.normalize(e.float(),dim=1)@V.T-16.77; return torch.stack([s[:,K==c].max(1).values for c in range(len(N))],1).float().numpy().astype('f2')
T,Q,J=[],[],[]; t0=time.time()
with cf.ThreadPoolExecutor(3) as X, torch.inference_mode(), torch.autocast('cpu',torch.bfloat16):
    for a in range(0,len(L),8):
        P=L[a:a+8]; R=list(X.map(lade,P)); g=torch.from_numpy(np.concatenate([r[0] for r in R])).permute(0,3,1,2).float()/127.5-1; k=torch.from_numpy(np.concatenate([r[1] for r in R])).permute(0,3,1,2).float()/127.5-1
        T.append(werte(M(g)).reshape(len(P),6,-1)); Q.append(werte(S(k)).reshape(len(P),6,-1)); J+=[i for _,i in P]
        if a%80==72: print(len(J),round(time.time()-t0),'s',flush=True); np.savez(D+'arbeit/eichen.neu.npz',t=np.concatenate(T),s=np.concatenate(Q),i=np.array(J)); import os; os.replace(D+'arbeit/eichen.neu.npz',D+'arbeit/eichen.npz')
np.savez(D+'arbeit/eichen.npz',t=np.concatenate(T),s=np.concatenate(Q),i=np.array(J)); print('fertig',len(J),round(time.time()-t0),'s')
