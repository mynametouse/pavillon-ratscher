"""where things are: the small model looks through windows. python fenster.py <out.jpg> ids…"""
import sys, json, time, numpy as np, onnxruntime as ort
from PIL import Image, ImageDraw, ImageFont
D='/home/user/ml/'; TX=np.load(D+'arbeit/texte.npz'); V,K,N=TX['v'],TX['k'],list(TX['id']); W=json.load(open(D+'arbeit/begriffe.json')); GR={b['id']:b['g'] for b in W}
o=ort.SessionOptions(); o.intra_op_num_threads=4; S=ort.InferenceSession(D+'aus_t/auge_i8.onnx',o,providers=['CPUExecutionProvider'])
def blick(im,k):
    x=np.asarray(im.resize((224,224),Image.BILINEAR,box=(k[0]*im.width,k[1]*im.height,k[2]*im.width,k[3]*im.height)),'f').transpose(2,0,1)[None]/127.5-1; e=S.run(None,{'bild':x})[0][0]; z=112.9*e@V.T-16.77; return np.array([z[K==c].max() for c in range(len(N))])
def raster(s,n): return [(i/(n-1)*(1-s),j/(n-1)*(1-s),i/(n-1)*(1-s)+s,j/(n-1)*(1-s)+s) for j in range(n) for i in range(n)]
def karte(F,Z,G=28,schaerfe=1.0):
    # each window tells of its middle most
    c=(np.arange(G)+.5)/G; A=np.zeros((G,G)); B=np.zeros((G,G))
    for (x0,y0,x1,y1),z in zip(F,Z):
        g=np.exp(-(((c-(x0+x1)/2)/((x1-x0)*.36))**2))[None,:]*np.exp(-(((c-(y0+y1)/2)/((y1-y0)*.36))**2))[:,None]; A+=g*z; B+=g
    return A/np.maximum(B,1e-6)
if __name__=='__main__':
    f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',12); ids=sys.argv[2:]; S0=400; W0=Image.new('RGB',(4*(S0+4),((len(ids)+3)//4)*(S0+4)),'white'); d=ImageDraw.Draw(W0); t=time.time()
    for n,i in enumerate(ids):
        im=Image.open(f'{D}oi/bilder/test/{i}.jpg').convert('RGB'); g=blick(im,(0,0,1,1)); F1=raster(.5,3); Z1=np.array([blick(im,k) for k in F1]); F2=raster(.33,5); Z2=np.array([blick(im,k) for k in F2]); al=np.maximum(g,np.concatenate([Z1,Z2]).max(0)-1.5); top=al.max()
        o_=[c for c in np.argsort(-al)[:14] if al[c]>max(top-4.5,-7) and al[c]>-7 and GR.get(N[c]) not in ('stil','zeit','stoff','sonst')][:7]; k=min(S0/im.width,S0/im.height); b=im.resize((int(im.width*k),int(im.height*k))); X,Y=(n%4)*(S0+4),(n//4)*(S0+4); W0.paste(b,(X,Y))
        for c in o_:
            A=.45*karte(F1,Z1[:,c])+.55*karte(F2,Z2[:,c]); q=A.argmax(); a=A.shape[0]; m=np.clip((A-(A.max()-1.2))/1.2,0,1)**2; cc=(np.arange(a)+.5)/a; u,v=(m.sum(0)*cc).sum()/m.sum(),(m.sum(1)*cc).sum()/m.sum(); px,py=X+u*b.width,Y+v*b.height
            d.ellipse([px-5,py-5,px+5,py+5],fill='white',outline='black'); d.text((px+7,py-7),f'{N[c]} {al[c]:.0f}',fill='yellow',font=f,stroke_width=2,stroke_fill='black')
    W0.save(sys.argv[1],quality=85); print('ok',round(time.time()-t,1),'s')
