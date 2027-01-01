import sys, glob, json; sys.path[:0]=['/tmp/haeuser']
from mess import *
def lade(p):
    R={}
    for f in sorted(glob.glob(p.replace('.json','.[0-9].json'))): R.update(json.load(open(f)))
    return {(int(k.split(',')[0]),int(k.split(',')[1])):v for k,v in R.items()}
if __name__=='__main__':
    R=lade(sys.argv[1]); G={}
    for (n,i),r in R.items(): G[n,i]=guete(n,np.frombuffer(r['m'].encode(),np.uint8).reshape(r['h'],r['b'])==49) if r else (0,1)
    A=tafel(G,sys.argv[1].split('/')[-1]); print('Sekunden im Mittel',round(np.mean([r['s'] for r in R.values() if r])/1000,2))
    for n in W:
        if (n,0) in A: print(n,''.join(A.get((n,i),'?') for i in range(3)),' '.join(f'+{G[n,i][0]:.2f} -{G[n,i][1]:.2f} ({R[n,i]["ganz"] or 0:.2f})' if R.get((n,i)) else '-' for i in range(3)))
