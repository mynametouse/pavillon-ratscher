import sys; sys.path[:0]=['/tmp/haeuser']
from orakel import *
def waehle(V, rand=.8, teil=.4, tief=.3, anteil=.75, seite=.2, spur=None):
    V=sorted(V,key=lambda o:-o['s']); P=[maske(o) for o in V]; b=0
    while True:
        B=P[b]; nB=B.sum(); w=None
        for j in range(len(V)):
            C=P[j]; n=C.sum()
            if j==b or n<teil*nB or n>.97*nB or (C&B).sum()<.95*n: continue
            d=V[b]['s']-V[j]['s']
            if d>rand or d<0 and False: continue
            R=B&~C; ys=np.nonzero(C.any(1))[0]; y0,y1=ys[0],ys[-1]+1; grenze=y1-tief*(y1-y0); yy=np.nonzero(R)[0]
            a=(yy>=grenze).mean()
            if (a>anteil and d<=rand) or d<=seite:
                if w is None or V[j]['s']>V[w]['s']: w=j
        if w is None: break
        b=w
    return V[b]
if __name__=='__main__':
    def probe(**k):
        G={}
        for key,V in R.items():
            n,i=map(int,key.split(',')); G[n,i]=guete(n,maske(waehle(V,**k)))
        return G
    for k in [dict(rand=0,seite=-1),dict(seite=-1),dict(seite=-1,rand=.5),dict(seite=-1,rand=1.2),dict(seite=-1,tief=.4),dict(seite=-1,tief=.2),dict(seite=-1,anteil=.6),dict(seite=-1,anteil=.9),dict(seite=.15),dict(seite=.25),dict(seite=-1,teil=.55),dict(seite=-1,rand=.8,teil=.3)]:
        tafel(probe(**k),' '.join(f'{a}{b}' for a,b in k.items()))
    G=probe(seite=-1); 
    for k in sorted(G):
        if art(G[k])!='o': print(k,art(G[k]),f'+{G[k][0]:.2f} -{G[k][1]:.2f}')
