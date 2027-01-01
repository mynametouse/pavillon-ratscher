# how good an outline of a house is: what hangs on it that is not the house, what of the house is missing
import sys, json, numpy as np; sys.path[:0]=['/home/user/ml/tinysam','/tmp/haeuser']
from PIL import Image, ImageDraw; from scipy import ndimage as nd; from wahr import W
L=json.load(open('/tmp/haeuser/wahl.json')); N=400; _C={}
def bild(n): return Image.open(f'/tmp/haeuser/emb/{n}.png').convert('RGB')
def wahr(n):
    if n in _C: return _C[n]
    m=bild(n); k=N/max(m.size); b,h=round(m.width*k),round(m.height*k)
    def fl(P):
        q=Image.new('L',(b,h)); z=ImageDraw.Draw(q)
        for p in P: z.polygon([(x*b/10,y*h/10) for x,y in p],fill=255)
        return np.asarray(q)>127
    T,D=fl(W[n]['T']),fl(W[n]['D']); r=max(2,round(N*.014)); S=nd.generate_binary_structure(2,1)
    Te=nd.binary_erosion(T,S,max(1,r//2),border_value=1)
    if Te.sum()<.5*T.sum(): Te=T
    _C[n]=(T,Te,~nd.binary_dilation(T|D,S,r),b,h); return _C[n]
def guete(n,M):
    """M: h × w mask, True = the thing"""
    T,Te,A,b,h=wahr(n); m=np.asarray(Image.fromarray((M*255).astype(np.uint8)).resize((b,h),Image.BILINEAR))>127
    return (m&A).sum()/T.sum(), (Te&~m).sum()/Te.sum()
Z,F=.08,.15
def art(zf):
    z,f=zf; return ('b' if z>Z and f>F else '+' if z>Z else '-' if f>F else 'o')
def wieviel(zf): z,f=zf; return max(0,1-z/1.0)*(1-f)
def tafel(R,was=''):
    """R[(n,i)] = (too much, missing)"""
    A={k:art(v) for k,v in R.items()}; L=list(A.values()); t=lambda q:sum(v==q for v in L)
    print(f'{was:26s} ganz {t("o"):2d}  zu viel {t("+"):2d}  zu wenig {t("-"):2d}  beides {t("b"):2d}  von {len(L)}   | Wand/Glas/Dach ganz:', *[sum(A[k]=='o' for k in A if k[1]==i) for i in range(3)])
    return A
