import sys, glob, json; sys.path[:0]=['/tmp/haeuser']
from mess import *
R={}
for f in sorted(glob.glob('/tmp/haeuser/alle.[0-9].json')): R.update(json.load(open(f)))
def maske(o): return np.frombuffer(o['p'].encode(),np.uint8).reshape(o['h'],o['b'])==49
if __name__=='__main__':
    B={};O={};T={};wo={}; from collections import Counter; C=Counter(); CO=Counter()
    for k,V in R.items():
        n,i=map(int,k.split(',')); g=[guete(n,maske(o)) for o in V]; b=max(range(len(V)),key=lambda j:V[j]['s']); q=max(range(len(V)),key=lambda j:wieviel(g[j])); B[n,i]=g[b]; O[n,i]=g[q]; wo[n,i]=(V[b]['wie'],V[b]['s'],V[q]['wie'],V[q]['s'],len(V)); C[V[b]['wie']]+=1; CO[V[q]['wie']]+=1
    a=tafel(B,'höchster Wert'); c=tafel(O,'bester von allen (Orakel)'); print(C); print(CO)
    for k in sorted(B):
        if a[k]!='o' or c[k]!='o': print(k,a[k],c[k],f'+{B[k][0]:.2f} -{B[k][1]:.2f}  |  +{O[k][0]:.2f} -{O[k][1]:.2f}',wo[k])
