"""Contact sheet: pictures with what is found in them. python bogen.py <out> <seed> [teacher|student npz]"""
import sys, json, numpy as np
from PIL import Image, ImageDraw, ImageFont
D='/home/user/ml/'; TX=np.load(D+'arbeit/texte.npz'); V,K,N=TX['v'],TX['k'],list(TX['id']); B={b['id']:b for b in json.load(open(D+'arbeit/begriffe.json'))}
aus,seed=sys.argv[1],int(sys.argv[2]); quelle=sys.argv[3] if len(sys.argv)>3 else D+'arbeit/lehrer_test.npz'
z=np.load(quelle); ids=list(z['i']); E=z['e'].astype('f'); C=np.stack([(112.9*E@V.T-16.77)[:,K==c].max(1) for c in range(len(N))],1)
px=np.load(D+'oi/px_test.npy',mmap_mode='r'); pi={i:k for k,i in enumerate(json.load(open(D+'oi/px_test.json')))}
Q=np.random.default_rng(seed); g=[k for k,n in enumerate(N) if B[n]['g'] in ('bau','sitzen','wasser','feuer','boden','licht','grenze','beet','deko','kind')]; w=Q.choice(g,24,replace=False); L=[]
for c in w:
    r=np.argsort(-C[:,c])[:40]; r=[k for k in r if C[k,c]>-9 and k not in L]
    if r: L.append(int(Q.choice(r)))
L=L[:20]; S=230; im=Image.new('RGB',(5*(S+6),4*(S+92)),'white'); d=ImageDraw.Draw(im); f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',11)
for n,k in enumerate(L):
    x,y=(n%5)*(S+6),(n//5)*(S+92); im.paste(Image.fromarray(np.asarray(px[pi[ids[k]]])).resize((S,S)),(x,y)); o=np.argsort(-C[k])[:9]
    t=[f'{B[N[c]]["name"]} {C[k,c]:.0f}' for c in o]
    for j in range(0,9,2): d.text((x+2,y+S+2+j//2*17),' · '.join(t[j:j+2]),fill='black',font=f)
im.save(aus,quality=88); print(aus,' '.join(f'{n//5+1}.{n%5+1}:{ids[k]}' for n,k in enumerate(L)))
