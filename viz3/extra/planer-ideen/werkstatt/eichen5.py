import sys; sys.path.insert(0,'/home/user/ml/arbeit')
from eichen4 import *
w=S[:,0]; g=np.clip(w.max(1)-4.5,-7,-3.5)[:,None]; X1=np.stack([w-g,np.broadcast_to(g,w.shape)],-1); P1=np.empty(w.shape)
for f in range(5): P1[fach==f]=logist(X1,WT,fach!=f,6.)[0][fach==f]
for n,Q_ in (('sechs',sig(P)),('einer',sig(P1))):
    a,b=Q_>=.5,WT>=.5; r=sorted([(int((a&~b)[:,c].sum()),N[c],int(a[:,c].sum()),int(b[:,c].sum()),int((a&b)[:,c].sum())) for c in range(nC)],reverse=True)
    print(n,'zu viel:',[f'{x[1]} {x[2]}/{x[3]} beide {x[4]}' for x in r[:45]])
c=N.index('kino'); print('kino', [(I[i],round(float(sig(P1)[i,c]),2),round(float(WT[i,c]),2),round(float(w[i,c]),1),round(float(T[i,0,c]),1)) for i in np.argsort(-P1[:,c])[:10]])
