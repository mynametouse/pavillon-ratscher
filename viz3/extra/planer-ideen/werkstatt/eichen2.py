import numpy as np, sys
sys.path.insert(0,'/home/user/ml/arbeit'); from eichen import *
def map_(P,Y):
    y=(Y>=.5).ravel()[np.argsort(-P.ravel())]; p=np.cumsum(y)/(np.arange(len(y))+1); return float((p*y).sum()/y.sum())
def bei(P,Y,r):
    o=np.argsort(-P.ravel()); y=(Y>=.5).ravel()[o]; c=np.cumsum(y); k=np.searchsorted(c,r*y.sum()); return c[k]/(k+1)
def zeig(n,P): print(f'{n:34s} mAP {map_(P,WT):.3f}   richtig bei da 50/60/70 %: '+' '.join(f'{100*bei(P,WT,r):.0f}' for r in (.5,.6,.7)),flush=True)
if __name__!='__main__': zeig=lambda *a: None
zeig('bisher',urteil(S,MEHR))
if __name__=='__main__':
  for lam in (30,100,300): zeig(f'gerade λ {lam}',urteil(np.load(D+f'eichen_s2_{lam}.npy'),MEHR))
# logistic: features of one concept in one photo
def zuege(z):
    w,k=z[:,0],np.sort(z[:,1:],1); s=np.maximum(w,k[:,-1]-1.5); g=np.clip(s.max(1)-4.5,-7,-3.5)[:,None]; return np.stack([w-g,k[:,-1]-g,k[:,-2]-g,np.broadcast_to(g,w.shape)],-1)
def logist(X,Y,tr,l2o=6.,runden=25):
    """shared slopes, one offset per concept drawn to 0 (l2o); soft targets"""
    n,c,k=X.shape; m=X[tr].reshape(-1,k).mean(0); s=X[tr].reshape(-1,k).std(0); A=np.concatenate([(X-m)/s,np.ones((n,c,1))],-1); b=np.zeros(k+1); b[-1]=-3; o=np.zeros(c)
    At,Yt=A[tr],Y[tr]
    for _ in range(runden):
        p=sig(At@b+o); w=np.maximum(p*(1-p),1e-5); r=Yt-p
        go=r.sum(0)-l2o*o; ho=w.sum(0)+l2o; o=o+np.clip(go/ho,-1,1)
        p=sig(At@b+o); w=np.maximum(p*(1-p),1e-5); r=Yt-p; F_=At.reshape(-1,k+1); H=(F_*w.reshape(-1,1)).T@F_+1e-3*np.eye(k+1); b=b+np.clip(np.linalg.solve(H,F_.T@r.ravel()),-1.5,1.5)
    return A@b+o,b,o,m,s
def kreuz(z,l2o=6.,Y=WT):
    X=zuege(z); P=np.empty(X.shape[:2])
    for f in range(5): P[fach==f]=logist(X,Y,fach!=f,l2o)[0][fach==f]
    return P
for n,z in [] if __name__!='__main__' else [('klein',S)]+[(f'gerade {l}',np.load(D+f'eichen_s2_{l}.npy')) for l in (30,100,300)]:
    for l in (2.,6.,20.):
        P=kreuz(z,l); zeig(f'logistisch {n}, Versatz {l}',P)
        if l==6.: print('      bei 0,5:',mess(sig(P),WT),'| bei 0,4:',mess(sig(P),WT,.4),flush=True)
