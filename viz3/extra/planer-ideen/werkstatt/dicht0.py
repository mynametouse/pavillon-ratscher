"""does the teacher know where things are? every patch through its own reading head"""
import sys, json, numpy as np, torch, torch.nn.functional as F
sys.path.insert(0,'/home/user/ml/arbeit'); import tvit
from PIL import Image, ImageDraw, ImageFont
torch.set_num_threads(4)
def dicht(L, x):  # n,256,768: each patch as if the head looked at it alone
    t=L.tokens(x); y=L.mat.o(L.mat.v(t)); return F.normalize((y+L.mm(L.mln(y))).float(),dim=2)
if __name__=='__main__':
    L,_,_=tvit.lehrer(); D='/home/user/ml/'; TX=np.load(D+'arbeit/texte.npz'); V,K,N=torch.from_numpy(TX['v']),TX['k'],list(TX['id'])
    ids=json.load(open('/tmp/probe/bogen_ids.json'))[:24]; f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',12); S=310; W=Image.new('RGB',(6*(S+4),4*(S+4)),'white'); d=ImageDraw.Draw(W)
    ims=[Image.open(f'{D}oi/bilder/test/{i}.jpg').convert('RGB') for i in ids]; x=torch.from_numpy(np.stack([np.asarray(m.resize((256,256),Image.BICUBIC)) for m in ims])).permute(0,3,1,2).float()/127.5-1
    with torch.inference_mode(), torch.autocast('cpu',torch.bfloat16): e=F.normalize(L(x).float(),dim=1); P=dicht(L,x)
    for n,(m,i) in enumerate(zip(ims,ids)):
        z=112.9*e[n]@V.T-16.77; C=[float(z[torch.from_numpy(K==c)].max()) for c in range(len(N))]; o=np.argsort(C)[::-1][:5]; k=min(S/m.width,S/m.height); b=m.resize((int(m.width*k),int(m.height*k))); X,Y=(n%6)*(S+4),(n//6)*(S+4); W.paste(b,(X,Y))
        for c in o:
            if C[c]<max(max(C)-4.5,-7) or C[c]<-7: continue
            j=np.flatnonzero(K==c)[int(z[torch.from_numpy(K==c)].argmax())]; q=(P[n]@V[j]).view(16,16).numpy(); a=int(q.argmax()); u,v=(a%16+.5)/16,(a//16+.5)/16; px,py=X+u*b.width,Y+v*b.height
            d.ellipse([px-5,py-5,px+5,py+5],fill='white',outline='black'); d.text((px+7,py-7),f'{N[c]} {q.max()-q.mean():.2f}',fill='yellow',font=f,stroke_width=2,stroke_fill='black')
    W.save('/tmp/probe/dicht0.jpg',quality=85); print('ok')
