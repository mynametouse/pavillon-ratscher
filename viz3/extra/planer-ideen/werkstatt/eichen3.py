import numpy as np, sys
sys.path.insert(0,'/home/user/ml/arbeit'); from eichen import *; from eichen2 import logist, map_, bei
M=np.load(D+'eichen_mehr.npz')['e'].astype('f'); m=len(M); E6=E[:m]; Y=WT[:m]; fa=fach[:m]
def norm(x): return x/np.linalg.norm(x,axis=-1,keepdims=True)
def zuege(w,k):
    q=np.sort(k,1); s=np.maximum(w,q[:,-1]-1.5); g=np.clip(s.max(1)-4.5,-7,-3.5)[:,None]; return np.stack([w-g,q[:,-1]-g,q[:,-2]-g,q[:,-min(5,q.shape[1]):].mean(1)-g,np.broadcast_to(g,w.shape)],-1)
def kreuz(X,l=4.):
    P=np.empty(X.shape[:2])
    for f in range(5): P[fa==f]=logist(X,Y,fa!=f,l)[0][fa==f]
    return P
def zeig(n,P): print(f'{n:44s} mAP {map_(P,Y):.3f}   richtig bei da 50/60/70 %: '+' '.join(f'{100*bei(P,Y,r):.0f}' for r in (.5,.6,.7)),'  ',mess(sig(P),Y),flush=True)
Sn=C(E6); Sm=C(M[:,:6]); Sb=C(norm(E6+M[:,:6])); W9=C(M[:,6:15]); W25=C(M[:,15:40])
if __name__=='__main__':
    zeig('6 Blicke',kreuz(zuege(Sn[:,0],Sn[:,1:])))
    zeig('6 Blicke, gespiegelt gemittelt',kreuz(zuege(Sb[:,0],Sb[:,1:])))
    zeig('ganz + gespiegelt, 5 Ausschnitte',kreuz(zuege(Sb[:,0],Sn[:,1:])))
    zeig('6 Blicke + 9 Fenster',kreuz(zuege(Sn[:,0],np.concatenate([Sn[:,1:],W9],1))))
    zeig('ganz + 9 Fenster',kreuz(zuege(Sn[:,0],W9)))
    zeig('6 Blicke + 34 Fenster',kreuz(zuege(Sn[:,0],np.concatenate([Sn[:,1:],W9,W25],1))))
    zeig('gespiegelt gemittelt + 34 Fenster',kreuz(zuege(Sb[:,0],np.concatenate([Sb[:,1:],W9,W25],1))))
    a=zuege(Sb[:,0],Sb[:,1:]); b=zuege(Sb[:,0],W9)[...,1:4]; c=zuege(Sb[:,0],W25)[...,1:4]; zeig('alles getrennt gewichtet',kreuz(np.concatenate([a,b,c],-1)))
    a=zuege(Sn[:,0],Sn[:,1:]); b=zuege(Sn[:,0],W9)[...,1:4]; c=zuege(Sn[:,0],W25)[...,1:4]; zeig('ohne Spiegel, getrennt gewichtet',kreuz(np.concatenate([a,b,c],-1)))
