"""type engine: sprites with motion blur, slams, slides, falling letters (from clips/tyson)"""
import cv2,numpy as np,subprocess,sys
from PIL import Image,ImageDraw,ImageFont
cv2.setNumThreads(1); W,H=1440,1080; KF,SF=(__import__('os').environ.get('KF') or 'f3/SairaExtraCondensed-SemiBold.ttf'),'f3/archivo-560.ttf'; K0,KS,ZMAX='f2/saira-extra-condensed.ttf',.76,262
WH,RD,BK=np.float32([244,240,232]),np.float32([208,24,38]),np.float32([12,11,13]); RG=np.random.default_rng(11)
WEAR=np.ones((1400,1800),np.float32)                               # clean type, no worn edges
def wear(a): h,w=a.shape; y,x=RG.integers(0,1400-h),RG.integers(0,1800-w); return a*WEAR[y:y+h,x:x+w]
def ink(t,font,z,tr=0,boxes=False):                            # text cut tight to its ink; '*' made big and centred
    S=2; F=ImageFont.truetype(font,int(z*S)); cap=-F.getbbox('H',anchor='ls')[1]; P=40; im=Image.new('L',(int(F.getlength(t)*1.5)+400,int(z*S*2))); d=ImageDraw.Draw(im); x=P; by=int(z*S*1.45); B=[]
    for i,c in enumerate(t):
        if c=='*':
            G=ImageFont.truetype(font,int(z*S*1.5)); g=Image.new('L',(int(z*S*2),int(z*S*3))); ImageDraw.Draw(g).text((40,z*S*2),'*',255,font=G,anchor='ls'); g=g.crop(g.getbbox()); im.paste(255,(int(x),int(by-cap/2-g.height/2)),g); w=g.width+z*S*.025
        else: d.text((x,by),c,255,font=F,anchor='ls'); w=F.getlength(t[i:i+2])-F.getlength(t[i+1:i+2]) if i+1<len(t) and t[i+1]!='*' else F.getlength(c)
        B.append((x,x+w)); x+=w+tr*S
    a=np.array(im); ys=np.where(a.any(1))[0]; xs=np.where(a.any(0))[0]; a=a[ys[0]:ys[-1]+1,xs[0]:xs[-1]+1]; h,w=a.shape; a=cv2.resize(a,(w//S,h//S),interpolation=cv2.INTER_AREA).astype(np.float32)/255
    return (a,[((l-xs[0])/S,(r-xs[0])/S) for l,r in B]) if boxes else a
def fit(t,w,font=KF):                                           # softer version: size taken from the old heavy cut, then a good quarter smaller and never huge
    if isinstance(w,tuple): return w[0]
    return min(200*w/ink(t,K0,200).shape[1]*KS,ZMAX)
class Sp:                                                       # one piece of type: alpha + colour (+ slab behind it)
    def __init__(s,a,col,slab=None,pad=(34,22),worn=True):
        a=wear(a) if worn else a
        if slab is not None:
            h,w=a.shape; H2,W2=h+pad[1]*2,w+pad[0]*2; al=np.ones((H2,W2),np.float32); e=np.interp(np.arange(H2),np.arange(0,H2+9,9),RG.uniform(0,.01,H2//9+2)[:len(np.arange(0,H2+9,9))])
            for y in range(H2): al[y,:int(e[y])]=0; al[y,W2-int(e[::-1][y])-1:]=0
            im=np.empty((H2,W2,3),np.float32); im[:]=slab; m=np.zeros((H2,W2),np.float32); m[pad[1]:pad[1]+h,pad[0]:pad[0]+w]=a; im+=(col-im)*m[...,None]; s.a=wear(al); s.c=im
        else: s.a=a; s.c=np.empty(a.shape+(3,),np.float32); s.c[:]=col
        s.h,s.w=s.a.shape
        s.a=np.pad(s.a,2); s.c=np.pad(s.c,((2,2),(2,2),(0,0)),mode='edge')
def aff(s,cx,cy,sx,sy,rot,px,py):                               # px,py: which point of the sprite sits on cx,cy
    r=np.deg2rad(rot); c,n=np.cos(r),np.sin(r); A=np.float32([[c*sx,-n*sy],[n*sx,c*sy]]); o=np.float32([s.w*px+2,s.h*py+2]); t=np.float32([cx,cy])-A@o; return np.float32([[A[0,0],A[0,1],t[0]],[A[1,0],A[1,1],t[1]]])
def draw(f,s,pose,shadow=.55,clip=None):                        # pose(t)->dict; several poses are averaged = motion blur
    Ms=[(aff(s,p['x'],p['y'],p.get('sx',p.get('s',1)),p.get('sy',p.get('s',1)),p.get('r',0),p.get('px',.5),p.get('py',.5)),p.get('a',1)) for p in pose]
    if max(a for _,a in Ms)<=0: return
    C=np.float32([[0,0,1],[s.w+4,0,1],[0,s.h+4,1],[s.w+4,s.h+4,1]]).T; P=np.hstack([m@C for m,_ in Ms]); x0,y0=np.floor(P.min(1)).astype(int)-50; x1,y1=np.ceil(P.max(1)).astype(int)+50; x0,y0,x1,y1=max(x0,0),max(y0,0),min(x1,W),min(y1,H)
    if x1-x0<4 or y1-y0<4: return
    A=np.zeros((y1-y0,x1-x0),np.float32); Cc=np.zeros((y1-y0,x1-x0,3),np.float32)
    for m,a in Ms:
        m=m.copy(); m[0,2]-=x0; m[1,2]-=y0; q=cv2.warpAffine(s.a,m,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR)*a; A+=q; Cc+=cv2.warpAffine(s.c,m,(x1-x0,y1-y0),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)*q[...,None]
    Cc/=np.maximum(A,1e-4)[...,None]; A/=len(Ms)
    if clip: yy=np.arange(y0,y1); A*=((yy>=clip[0])&(yy<clip[1]))[:,None]
    p=f[y0:y1,x0:x1]
    if shadow: q=cv2.resize(A,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA); q=cv2.GaussianBlur(q,(0,0),4.5); q=cv2.resize(q,(x1-x0,y1-y0)); p*=1-np.clip(q*shadow*1.3,0,shadow)[...,None]
    p+=(Cc-p)*np.clip(A,0,1)[...,None]
eo=lambda u:1-(1-np.clip(u,0,1))**3
def back(u,k=1.9): u=np.clip(u,0,1)-1; return u*u*((k+1)*u+k)+1
def blur(fn,n,t0,fast=6): return [fn(n-.6*i/13) for i in range(14)] if n-t0<fast else [fn(n)]
L=[]                                                            # (start,end,function(f,n))
def add(a,b,fn): L.append((a,b,fn))
def smalls(ws,x,y,end,right=False,z=43,col=WH):                 # small words: snap in one by one when spoken, alternating up / down
    t=' '.join(w for w,_ in ws); al,B=ink(t,SF,z,1.2,True); x0=x-al.shape[1] if right else x; i=0
    for j,(w,n0) in enumerate(ws):
        l=B[i][0]; r=B[i+len(w)-1][1]; i+=len(w)+1; l=max(int(l)-1,0); r=min(int(r)+2,al.shape[1]); s=Sp(al[:,l:r],col,worn=False); d=26 if j%2 else -26
        add(n0,end,lambda f,n,s=s,cx=x0+(l+r)/2,n0=n0,d=d: draw(f,s,[dict(x=cx,y=y+al.shape[0]/2+d*(1-back((n-n0+1)/4)),a=min(1,.55+.45*(n-n0)))],.6))
    return al.shape
SHAKE=[]; FX={}
def shake(n,amp,k=5): SHAKE.append((n,amp,k))
hold=lambda n,n0,k=.0006: 1+k*(n-n0)
def slam(t,x,y,w,n0,end,col=WH,right=False,rot=0,big=1.35,slab=None,pad=(34,22),jit=0,grow=.0006,sh=.55,cols={}):
    s=Sp(ink(t,KF,fit(t,w)),col,slab,pad); alt={k:Sp(ink(t,KF,fit(t,w)),c,slab,pad) for k,c in cols.items()}; cx=x-s.w/2 if right else x+s.w/2; cy=y+s.h/2
    def pose(m,n):
        u=eo((m-n0+1)/4); k=(big+(1-big)*u)*hold(m,n0,grow); j=RG.normal(0,jit,2) if jit and n>n0+3 and n%2==0 else (0,0); return dict(x=cx+j[0],y=cy+j[1],s=k,r=rot*(1 if u>=1 else u*1.0),a=.35+.65*u)
    add(n0,end,lambda f,n: draw(f,alt.get(n,s),blur(lambda m:pose(m,n),n,n0,4),sh)); return s
def letters(t,x,y,w,n0,end,col=WH,step=1.,right=False,mode='rise',cols=None):      # letters arrive one after another
    a,B=ink(t,KF,fit(t,w),0,True); a=wear(a); x0=x-a.shape[1] if right else x; h=a.shape[0]
    for j,(l,r) in enumerate(B):
        l,r=max(int(l),0),min(int(r)+1,a.shape[1]); s=Sp(a[:,l:r],cols[j] if cols else col,worn=False); tj=n0+j*step
        def fn(f,n,s=s,l=l,r=r,j=j,tj=tj):
            if n+1<=tj: return
            def pose(m):
                u=(m-tj+1)/5; b=back(u,1.5)
                if mode=='rise': return dict(x=x0+(l+r)/2,y=y+h/2+(1-b)*h*1.1)
                if mode=='drop': return dict(x=x0+(l+r)/2,y=y+h/2-(1-eo(u))*420,r=(1-b)*(16 if j%2 else -16),a=min(1,.3+u))
                if mode=='spin': return dict(x=x0+(l+r)/2,y=y+h/2,sx=max(.04,b),sy=1.25-.25*b)
            draw(f,s,blur(pose,n,tj,5),.55,(y-14,y+h+8) if mode=='rise' else None)
        add(int(np.floor(tj)),end,fn)
    return a.shape
def slide(t,x,y,w,n0,end,col=WH,right=False,frm=700,slab=None,pad=(34,22),k=7,rot=0):
    s=Sp(ink(t,KF,fit(t,w)),col,slab,pad); cx=x-s.w/2 if right else x+s.w/2; cy=y+s.h/2
    add(n0,end,lambda f,n: draw(f,s,blur(lambda m:dict(x=cx+(1-back((m-n0+1)/k,1.4))*frm,y=cy,s=hold(m,n0),r=rot),n,n0,7),.55)); return s
def scrawl(x0,x1,y,h,n0,end,col=RD,passes=5,dur=7,th=9,seed=3):  # a fast angry marker scribble over a word
    r=np.random.default_rng(seed); P=[]
    for i in range(passes*2+1): P.append((x0+(x1-x0)*(i/(passes*2))*.55+(0 if i%2==0 else (x1-x0)*.45)+r.normal(0,8),y+(h/2 if i%2==0 else -h/2)+r.normal(0,h*.09)))
    P=np.array(P); t=np.linspace(0,len(P)-1,900); X=np.interp(t,range(len(P)),P[:,0]); Y=np.interp(t,range(len(P)),P[:,1]); X=cv2.GaussianBlur(X.astype(np.float32)[None],(0,0),7)[0]; Y=cv2.GaussianBlur(Y.astype(np.float32)[None],(0,0),7)[0]; q=th*(.75+.45*np.abs(np.sin(t*2.2)))
    def fn(f,n):
        m=int(900*min(1,(n-n0+1)/dur)); A=np.zeros((H,W),np.uint8)
        for i in range(1,m): cv2.line(A,(int(X[i-1]*8),int(Y[i-1]*8)),(int(X[i]*8),int(Y[i]*8)),255,max(int(q[i]),1),cv2.LINE_AA,3)
        a=A.astype(np.float32)/255*WEAR[:H,:W]; f+=(col-f)*a[...,None]*.96
    add(n0,end,fn)
