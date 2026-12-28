"""the final line: fitted on all 1,500 photos; its out-of-fold judgement against what people have confirmed (Open Images labels)"""
import numpy as np, sys, json, pickle
sys.path.insert(0,'/home/user/ml/arbeit'); from eichen import *; from eichen2 import logist, map_, bei
def zuege(z):
    w,k=z[:,0],np.sort(z[:,1:],1); s=np.maximum(w,k[:,-1]-1.5); g=np.clip(s.max(1)-4.5,-7,-3.5)[:,None]; return np.stack([w-g,k[:,-1]-g,k[:,-2]-g,np.broadcast_to(g,w.shape)],-1)
X=zuege(S); P=np.empty(X.shape[:2])
for f in range(5): P[fach==f]=logist(X,WT,fach!=f,6.)[0][fach==f]
W=sig(P); ALT=sig(urteil(S,MEHR))
LAB=pickle.load(open(D+'labels_klein.pkl','rb')); L={**LAB['val'],**LAB['test']}
def leute(W,s):
    r=[]; 
    for p,b in paare.PAAR.items():
        c=N.index(p); b=set([b] if isinstance(b,str) else b); J=[L.get(i,([],[])) for i in I]
        pos=np.array([bool(b&set(j[0])) for j in J]); neg=np.array([not b&set(j[0]) and bool(b&set(j[1])) for j in J])
        an=W[:,c]>=s; r.append((p,int(pos.sum()),int(neg.sum()),int((an&pos).sum()),int((an&neg).sum()),int((an&~pos&~neg).sum())))
    return r
if __name__=='__main__':
    print(next(iter(L.items())))
    for n,Q_ in (('alt',ALT),('neu',W),('groß',WT)):
        R=leute(Q_,.5); tp=sum(r[3] for r in R); fp=sum(r[4] for r in R); un=sum(r[5] for r in R); po=sum(r[1] for r in R); print(f'{n:5s} da {100*tp/po:.0f} %  bestätigt {tp}  widerlegt {fp}  ungeprüft {un}')
    for a,b in zip(leute(W,.5),leute(WT,.5)): print(f'{a[0]:14s} da {a[1]:4d} nicht {a[2]:4d} | klein {a[3]:4d} {a[4]:4d} {a[5]:4d} | groß {b[3]:4d} {b[4]:4d} {b[5]:4d}')
    U,b,o,m,s=logist(X,WT,np.ones(len(X),bool),6.); print('Steigungen',(b[:-1]/s).round(3),'Grund',round(float(b[-1]-(b[:-1]*m/s).sum()),3)); j=np.argsort(o); print('Versatz',[(N[i],round(float(o[i]),1)) for i in [*j[:12],*j[-12:]]])
    # precision against people for a common shift of the line, and for each of the weak ones
    for v in (-1,-.5,0,.5):
        R=leute(sig(P+v),.5); tp=sum(r[3] for r in R); fp=sum(r[4] for r in R); po=sum(r[1] for r in R); print(f'Schub {v:+.1f}: da {100*tp/po:.0f} %  bestätigt {tp} widerlegt {fp} → {100*tp/(tp+fp):.0f} %   je Foto {float((sig(P+v)>=.5).sum(1).mean()):.1f}')
    for w in ('steinmauer','holzdeck','rose','holzzaun','rasen','hecke'):
        for v in (0,-1,-2):
            r=[q for q in leute(sig(P+v),.5) if q[0]==w][0]; print(w,v,r[1:],end='   ')
        print()
    # one look alone (the many pictures of a board): a line of its own
    w=S[:,0]; g=np.clip(w.max(1)-4.5,-7,-3.5)[:,None]; X1=np.stack([w-g,np.broadcast_to(g,w.shape)],-1); P1=np.empty(w.shape)
    for f in range(5): P1[fach==f]=logist(X1,WT,fach!=f,6.)[0][fach==f]
    print('ein Blick: mAP',round(map_(P1,WT),3),mess(sig(P1),WT),'  sechs: mAP',round(map_(P,WT),3)); R=leute(sig(P1),.5); tp=sum(r[3] for r in R); fp=sum(r[4] for r in R); print('   gegen Leute',tp,fp,round(tp/(tp+fp),3))
    U,b1,o1,m1,s1=logist(X1,WT,np.ones(len(X),bool),6.)
    # two that people contradict more often than not, in the large model as well: surer before they are said
    leute_=dict(steinmauer=-.7,holzdeck=-.7); weg=lambda o: [round(float(o[i])+leute_.get(x,0),2) for i,x in enumerate(N)]
    json.dump(dict(a=[round(float(x),4) for x in b[:-1]/s],grund=round(float(b[-1]-(b[:-1]*m/s).sum()),3),mehr=weg(o),eng=dict(a=[round(float(x),4) for x in b1[:-1]/s1],grund=round(float(b1[-1]-(b1[:-1]*m1/s1).sum()),3),mehr=weg(o1)),unter=4.5,lo=-7,hi=-3.5,teil=1.5),open(D+'eichung.json','w'))
