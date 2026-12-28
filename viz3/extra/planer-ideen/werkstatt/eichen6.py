import sys; sys.path.insert(0,'/home/user/ml/arbeit')
from eichen4 import *
def alles(S,n):
    X=zuege(S); P=np.empty(X.shape[:2])
    for f in range(5): P[fach==f]=logist(X,WT,fach!=f,6.)[0][fach==f]
    w=S[:,0]; g=np.clip(w.max(1)-4.5,-7,-3.5)[:,None]; X1=np.stack([w-g,np.broadcast_to(g,w.shape)],-1); P1=np.empty(w.shape)
    for f in range(5): P1[fach==f]=logist(X1,WT,fach!=f,6.)[0][fach==f]
    for m,Q_ in (('sechs',P),('einer',P1)):
        R=leute(sig(Q_),.5); tp=sum(r[3] for r in R); fp=sum(r[4] for r in R); po=sum(r[1] for r in R)
        print(f'{n:22s} {m}  mAP {map_(Q_,WT):.3f}  bei da 50/60/70: '+' '.join(f'{100*bei(Q_,WT,r):.0f}' for r in (.5,.6,.7)),'|',mess(sig(Q_),WT),f'| Leute da {100*tp/po:.0f} richtig {100*tp/(tp+fp):.0f}',flush=True)
if __name__=='__main__':
    alles(S,'Ti gelernt')
    for f in sys.argv[1:]: alles(C(np.load(D+f)['e'].astype('f')),f)
