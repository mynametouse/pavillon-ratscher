"""What the small model gets wrong in the same way every time is put right in the sentences it compares pictures with, and how sure is sure is set against the large model's judgement.
1. every concept: a straight line from the small model's vector to the difference between the large model's likeness and its own (ridge, all looks of photos neither saw in training)
2. a logistic line from „how far above the picture's own limit" to „the large model calls it there", with an offset for each concept that is drawn towards the common one"""
import json, pickle, sys, numpy as np
sys.path.insert(0,'/home/user/ml/arbeit'); import paare
D='/home/user/ml/arbeit/'; TX=np.load(D+'texte.npz'); V,K,N=TX['v'].astype('f'),TX['k'].astype(int),[str(x) for x in TX['id']]; Z=np.load(D+'eichen.npz'); Q=np.load(D+'eichen_klein.npz'); B={b['id']:b for b in json.load(open(D+'begriffe.json'))}
nC=len(N); O_=np.argsort(K,kind='stable'); V_=V[O_]; AB_=np.searchsorted(K[O_],np.arange(nC))
def C(e): return np.maximum.reduceat((112.9*e.reshape(-1,768)@V_.T-16.77),AB_,1).reshape(*e.shape[:-1],nC)
E=Q['e'].astype('f'); T=Z['t'][:len(E)].astype('f'); S=C(E); I=[str(i) for i in Q['i']]; n=len(E); print('Fotos',n,'Blicke',n*6)
G=np.concatenate([Q['g_val'],Q['g_test']]).astype('f'); GT=C(np.concatenate([Q['t_val'],Q['t_test']]).astype('f')); GS=C(G); GI=[str(i) for i in np.concatenate([Q['i_val'],Q['i_test']])]
rng=np.random.default_rng(1); fach=rng.integers(0,5,n); F=dict(zip(I,fach)); gf=np.array([F.get(i,rng.integers(0,5)) for i in GI])
# ---- 1 ----
def grad(Xe,R,lam,w=None):
    """ridge with a free constant: R ≈ Xe·d + a"""
    w=np.ones(len(Xe),'f') if w is None else w; W=w.sum(); m=(w[:,None]*Xe).sum(0)/W; r=(w[:,None]*R).sum(0)/W; X=Xe-m; H=(X*w[:,None]).T@X+lam*np.eye(Xe.shape[1]); d=np.linalg.solve(H.astype('f8'),((X*w[:,None]).T@(R-r)).astype('f8')).astype('f'); return d,r-m@d
def daten(tr):   # looks of the photos of these fifths
    a=np.isin(fach,tr); b=np.isin(gf,tr)&~np.isin(GI,I); return np.concatenate([E[a].reshape(-1,768),G[b]]),np.concatenate([(T[a]-S[a]).reshape(-1,nC),(GT-GS)[b]])
SONST=[i for i,x in enumerate(N) if B[x]['g'] in ('sonst',)]
# ---- 2 ----
A,UNT,LO,HI,TEIL=.9,4.5,-7,-3.5,1.5; MEHR=np.array([dict(kuebel=1.5,rasen=1.5,laterne=1.2,kerze=1.,bank=.6,trampolin=1.,wein=-1.).get(x,0) for x in N])
def urteil(z,mehr,teil=TEIL,a=A):
    s=np.maximum(z[:,0],(z[:,1:]-teil).max(1))+mehr; g=np.clip(s.max(1)-UNT,LO,HI)[:,None]; return a*(s-g)
sig=lambda x: 1/(1+np.exp(-np.clip(x,-30,30)))
WT=sig(urteil(T,MEHR)); ZEIG=np.array([B[x]['g'] not in ('zeit',) for x in N])
def mess(P,Y,s=.5):
    p,y=P>=s,Y>=.5; tp=(p&y).sum(); return f'da {100*tp/max(1,y.sum()):.1f} %  richtig {100*tp/max(1,p.sum()):.1f} %  je Foto {p.sum(1).mean():.1f} statt {y.sum(1).mean():.1f}'
if __name__=='__main__':
    print('bisher            ',mess(sig(urteil(S,MEHR)),WT))
    for lam in (3,10,30,100,300):
        S2=np.empty_like(S); G2=np.empty_like(GS)
        for f in range(5):
            d,a=grad(*daten([k for k in range(5) if k!=f]),lam); m=fach==f; S2[m]=S[m]+E[m]@d+a; g=gf==f; G2[g]=GS[g]+G[g]@d+a
        r0,r1=np.abs(S-T)[T>-7].mean(),np.abs(S2-T)[T>-7].mean(); LAB=pickle.load(open(D+'labels_klein.pkl','rb')); L={**LAB['val'],**LAB['test']}
        ap=[[paare.ap(X[:,N.index(p)],GI,L,b) for p,b in paare.PAAR.items()] for X in (GT,GS,G2)]; ap=[np.mean([v for v in x if v is not None]) for x in ap]
        print(f'λ {lam:4d}: Abstand wo stark {r0:.2f} → {r1:.2f}  AP groß {ap[0]:.3f} klein {ap[1]:.3f} → {ap[2]:.3f}   ',mess(sig(urteil(S2,MEHR)),WT),flush=True)
        np.save(D+f'eichen_s2_{lam}.npy',S2)
