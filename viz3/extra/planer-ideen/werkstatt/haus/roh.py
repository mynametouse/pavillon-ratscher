import sys, json; sys.path[:0]=['/tmp/haeuser']
from mess import *
A={}
for n in W:
    m=Image.open(f'/tmp/haeuser/foto/{L[n][1]}.jpg').convert('RGB'); m.thumbnail((768,768),Image.LANCZOS); a=np.dstack([np.asarray(m),np.full((m.height,m.width),255,np.uint8)]); a.tofile(f'/tmp/haeuser/emb/{n}.rgba'); A[n]=dict(b=m.width,h=m.height,X=[(x/10,y/10) for x,y in W[n]['X']])
json.dump(A,open('/tmp/haeuser/roh.json','w')); print(len(A))
