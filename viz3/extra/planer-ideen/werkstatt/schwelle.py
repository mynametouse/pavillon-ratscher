"""At which likeness is a concept there? Logistic fit of the checked labels on the teacher's logit, per pair of paare.py."""
import sys, json, pickle, numpy as np
sys.path.insert(0,'/home/user/ml/arbeit'); import paare
D='/home/user/ml/arbeit/'; TX=np.load(D+'texte.npz'); V,K,N=TX['v'],TX['k'],list(TX['id']); LAB=pickle.load(open(D+'labels_klein.pkl','rb'))
ids,E=[],[]
for t in ('val','test'): z=np.load(D+f'lehrer_{t}.npz'); ids+=list(z['i']); E.append(z['e'].astype('f'))
E=np.concatenate(E); Z=112.9*E@V.T-16.77; C=np.stack([Z[:,K==c].max(1) for c in range(len(N))],1); L={**LAB['val'],**LAB['test']}
def fit(x,y,l2=.02):
    a,t=0.6,-6.
    for _ in range(60):
        p=1/(1+np.exp(-a*(x-t))); w=np.maximum(p*(1-p),1e-6); 
        J=np.stack([(x-t),-a*np.ones_like(x)],1); g=J.T@(p-y)+l2*np.array([a-.6,(t+6)*.3])*len(x)*.05; H=(J*w[:,None]).T@J+np.eye(2)*l2*len(x)*.05+1e-3*np.eye(2); s=np.linalg.solve(H,g); a-=np.clip(s[0],-.2,.2); t-=np.clip(s[1],-2,2); a=max(a,.15)
    return a,t
R=[]
for a_,b_ in paare.PAAR.items():
    c=N.index(a_); y=np.array([1 if b_ in L[i][0] else 0 if b_ in L[i][1] else -1 for i in ids]); q=y>=0
    if y[q].sum()<8 or (y[q]==0).sum()<5: continue
    x=C[q,c]; a,t=fit(x,y[q].astype(float)); pos,neg=x[y[q]==1],x[y[q]==0]; alle=C[:,c]
    R.append((a_,a,t,int(y[q].sum()),int((y[q]==0).sum()))); print(f'{a_:14s} a {a:.2f} t {t:6.1f}  pos {len(pos):4d} [{np.percentile(pos,20):6.1f} {np.median(pos):6.1f}]  neg {len(neg):4d} [{np.median(neg):6.1f} {np.percentile(neg,80):6.1f}]  alle>t {100*(alle>t).mean():.1f} %')
T=np.array([r[2] for r in R]); print('t: Median',np.median(T).round(2),'10/90 %',np.percentile(T,[10,90]).round(1),' a: Median',np.median([r[1] for r in R]).round(2))
