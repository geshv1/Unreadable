"""python3 hit.py s <frames> -> h.jpg   python3 hit.py r a b -> hp<a>.mp4   captions on both sides, every key word with its own move"""
import cv2,numpy as np,subprocess,sys
from PIL import Image,ImageDraw,ImageFont
cv2.setNumThreads(1); W,H=1440,1080; KF,SF='f2/saira-extra-condensed.ttf','f2/archivo-black.ttf'
WH,RD,BK=np.float32([245,242,236]),np.float32([222,22,24]),np.float32([14,12,13]); RG=np.random.default_rng(11)
_n=cv2.GaussianBlur(RG.normal(0,1,(1400,1800)).astype(np.float32),(0,0),1.5); WEAR=(_n/_n.std()>-2.6).astype(np.float32); WEAR=cv2.GaussianBlur(WEAR,(0,0),.7)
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
def fit(t,w,font=KF): a=ink(t,font,200); return 200*w/a.shape[1]
class Sp:                                                       # one piece of type: alpha + colour (+ slab behind it)
    def __init__(s,a,col,slab=None,pad=(34,22),worn=True):
        a=wear(a) if worn else a
        if slab is not None:
            h,w=a.shape; H2,W2=h+pad[1]*2,w+pad[0]*2; al=np.ones((H2,W2),np.float32); e=np.interp(np.arange(H2),np.arange(0,H2+9,9),RG.uniform(0,7,H2//9+2)[:len(np.arange(0,H2+9,9))])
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
def smalls(ws,x,y,end,right=False,z=50,col=WH):                 # small words: snap in one by one when spoken, alternating up / down
    t=' '.join(w for w,_ in ws); al,B=ink(t,SF,z,1.2,True); x0=x-al.shape[1] if right else x; i=0
    for j,(w,n0) in enumerate(ws):
        l=B[i][0]; r=B[i+len(w)-1][1]; i+=len(w)+1; l=max(int(l)-1,0); r=min(int(r)+2,al.shape[1]); s=Sp(al[:,l:r],col,worn=False); d=26 if j%2 else -26
        add(n0,end,lambda f,n,s=s,cx=x0+(l+r)/2,n0=n0,d=d: draw(f,s,[dict(x=cx,y=y+al.shape[0]/2+d*(1-back((n-n0+1)/4)),a=min(1,.55+.45*(n-n0)))],.6))
    return al.shape
SHAKE=[]; FX={}
def shake(n,amp,k=5): SHAKE.append((n,amp,k))
hold=lambda n,n0,k=.0016: 1+k*(n-n0)
def slam(t,x,y,w,n0,end,col=WH,right=False,rot=0,big=1.9,slab=None,pad=(34,22),jit=0,grow=.0016,sh=.55,cols={}):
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
# ---------------------------------------------------------------- the words, his timing
smalls([('LET',0),('HIM',6),('DO',10)],60,560,27); slam('SOMETHING',56,618,560,14,27); smalls([('ABOUT',20),('IT',25)],60,618+ink('SOMETHING',KF,fit('SOMETHING',560)).shape[0]+20,27)            # left
smalls([('WE',27),('GONNA',31)],874,46,53); slam('FIGHT',868,104,404,36,53,WH,big=2.6,slab=RD,rot=-2.5); smalls([('ANYWAY',44)],874,346,53); shake(36,9)                                               # right, red slab
smalls([('SO',53),('WHY',56),('DOES',61),('IT',66)],60,560,89); letters('MATTER?',56,620,520,70,89,step=.8)                                                                                      # left, letters rise
smalls([('DO',89),('YOU',92)],1384,50,100,True); slide('THINK',1384,108,430,96,100,right=True); slam('SO?',60,360,400,101,106,RD,big=2.2)                                                         # right -> left on his cut
def what():
    s=Sp(ink('WHAT?',KF,fit('WHAT?',560)),BK); add(106,118,lambda f,n: draw(f,s,blur(lambda m:dict(x=44,y=900,px=0,py=1,sx=.86+.02*(m-106)/12,sy=1.9*max(.05,back((m-106+1)/6,1.6))),n,106,6),0)); s2=Sp(ink('WHAT?',KF,fit('WHAT?',480)),WH); add(118,121,lambda f,n: draw(f,s2,[dict(x=44,y=900,px=0,py=1,sx=1,sy=1.9)],.5))
what()                                                                                                                                                                                          # black on the bright wall, shoots up
smalls([('I’LL',121),('SAY',129)],1384,742,141,True); slide('SOMETHING',1384,800,600,134,141,right=True,k=5)                                                                                       # right
smalls([('EVEN',141)],60,196,177)
def more():
    a=ink('MORE',KF,fit('MORE',430)); o=np.clip(cv2.dilate(a,np.ones((3,3)))-cv2.erode(a,cv2.getStructuringElement(2,(7,7))),0,1); so,ho=Sp(a,WH),Sp(o,WH,worn=False); rd=Sp(a,RD); h=a.shape[0]; ys=[250,250+h+16,250+2*h+32]
    for i,(y,n0) in enumerate(zip(ys,(147,149,151))):
        def fn(f,n,i=i,y=y,n0=n0):
            on=(n-151)//3%3 if n>=153 else -1; s=(rd if i==2 and n<153 else so if n<153 else (rd if i==on else ho)); g=1.0+(.05 if i==on and (n-151)%3==0 else 0)
            draw(f,s,blur(lambda m:dict(x=56,y=y+h/2-(1-eo((m-n0+1)/3))*(h+16),px=0,sx=g,sy=g),n,n0,3),.5)
        add(n0,177,fn)
    return ys[2]+h
yb=more(); slide('INTENSE',52,yb+22,360,152,177,BK,frm=-600,slab=WH,pad=(26,16),k=5)                                                                                                           # left, stack that keeps punching
def fem():
    s=Sp(ink('F**K ’EM',KF,fit('F**K ’EM',1180)),RD); w=Sp(ink('F**K ’EM',KF,fit('F**K ’EM',1180)),WH)
    def pose(m):
        u=eo((m-176)/3); v=back((m-184)/6,1.2) if m>184 else 0; k=(1.6-.6*u)*(1-.42*v); return dict(x=720+(56+.58*s.w/2-720)*v,y=560+(500-560)*v,s=k,r=-3*(1-v)*u,a=.4+.6*u)
    add(177,203,lambda f,n: draw(f,w if n==178 else s,blur(pose,n,177,14),.6))
fem(); shake(177,13,7)                                                                                                                                                                          # full screen, then locks left
smalls([('DO',203),('YOU',209),('THINK',211)],1384,36,265,True); smalls([('YOU',216),('COULD',220)],1384,86,265,True); ab=letters('BEAT',870,144,400,222,265,step=.7,mode='drop'); ly=144+ab[0]+18          # right, letters fall in
ln=letters('LENNOX',870,ly,190,228,265,step=.5,mode='spin'); letters('LEWIS',1084,ly,150,240,265,step=.5,mode='spin'); scrawl(862,1244,ly+ln[0]/2,ln[0]*.95,247,265,dur=6)                                   # his name scratched out
slam('MIKE?',56,610,400,248,265,WH,rot=-4,big=.3)                                                                                                                                                # left, answers the right side
for a in (0,1):                                                                                                                                                                                 # step aside while KILL fills the screen
    q=len(L); smalls([('I',265),('KNOW',272)],60,470,310); smalls([('I',277),('COULD',281)],60,520,310); L[q:]=[(x if a==0 else 288,284 if a==0 else 310,fn) for x,_,fn in L[q:]]
def kill():
    a=ink('KILL',KF,fit('KILL',430)); s,w,b=Sp(a,RD),Sp(a,WH),Sp(a,BK); r=np.random.default_rng(5)
    def pose(m,n):
        u=eo((m-283)/3); v=eo((m-286)/4) if m>286 else 0; j=r.normal(0,3.2,2) if n>291 and n%2==0 and n<304 else (0,0); k=(3.6-.6*u)*(1-v)+1*v; return dict(x=720+(56+s.w/2-720)*v+j[0],y=640+(582+s.h*.65-640)*v+j[1],sx=k*(1-v)+v,sy=(k*(1-v)+v*1.3)*1.,r=j[0]*.25)
    add(284,310,lambda f,n: draw(f,b if n in(284,285) else w if n==301 else s,blur(lambda m:pose(m,n),n,284,8),0 if n<286 else .6))
kill(); shake(284,15,9); FX.update({284:'red',285:'red'}); slam('HIM',1010,92,270,293,310,WH,big=2.4)                                                                                                # red frame, fills the screen, locks left; HIM right
smalls([('LET’S',313),('LEAVE',320),('IT',325)],60,560,353)
def swing(t,x,y,w,n0,end,right=False):                                                                                                                                                          # hangs and swings like the speed bag behind it
    s=Sp(ink(t,KF,fit(t,w)),WH); cx=x-s.w/2 if right else x+s.w/2; q=1 if right else -1
    add(n0,end,lambda f,n: draw(f,s,blur(lambda m:dict(x=cx,y=y-60,px=.5,py=-60/s.h,r=q*30*np.exp(-(m-n0)/7)*np.cos((m-n0)*.75),a=min(1,.5+(m-n0)*.5)),n,n0,9),.55))
swing('LIKE',56,622,330,327,353); swing('THAT',1384,622,360,334,353,True)
smalls([('I',353),('DON’T',359),('KNOW',365)],56,150,389); smalls([('ABOUT',367)],56,200,389); slide('ALL',56,262,340,371,389,frm=-520,k=5); slide('THAT',1390,262,430,373,389,right=True,frm=560,k=5)   # one each side of his head
letters('BEATING',330,846,780,379,389,step=.7,cols=[RD]*7,mode='drop')
smalls([('ALL',389),('THAT',392)],874,40,427)
def decision():                                                                                                                                                                                 # a stamp that loses its grip and drops
    a=ink('DECISION',KF,fit('DECISION',400)); h,w=a.shape; p=26; b=np.zeros((h+2*p,w+2*p),np.float32); b[p:-p,p:-p]=a; cv2.rectangle(b,(5,5),(w+2*p-6,h+2*p-6),1.,9); s=Sp(b,WH)
    def pose(m):
        u=eo((m-395)/3); q=max(0,m-414); return dict(x=864+q*9.0,y=96+q*q*4.6 if q>5 else 96,px=0,py=0,s=1.7-.7*u,r=4*u+(26*back(q/6,2.2) if q else 0),a=u)
    add(396,427,lambda f,n: draw(f,s,blur(pose,n,396,3) if n<414 else blur(pose,n,n),.5))
decision(); shake(396,6,4); smalls([('STUFF',412)],874,272,427)
smalls([('I',427),('KNOW',433),('I',437),('COULD',439)],60,478,470); smalls([('BEAT',443),('HIM',447),('TO',452)],60,528,470)
def obl():
    a,B=ink('OBLIVION',KF,fit('OBLIVION',1290),0,True); a=wear(a); h,w=a.shape; x0,y0=(W-w)//2,590; r=np.random.default_rng(8); no=cv2.GaussianBlur(r.normal(0,1,(h,w)).astype(np.float32),(0,0),5); no=np.argsort(np.argsort(no.ravel()[::7])); no=cv2.GaussianBlur(r.normal(0,1,(h,w)).astype(np.float32),(0,0),4); no/=no.std()
    D=[(r.normal(0,1),r.uniform(.4,1.4),r.normal(0,1)) for _ in B]
    def fn(f,n):
        q=max(0,n-468)
        for (l,rr),d in zip(B,D):
            l,rr=max(int(l),0),min(int(rr)+1,w); al=a[:,l:rr]
            if q: al=al*np.clip((no[:,l:rr]+3.2-q*.33)*3,0,1)
            s=Sp(al,WH if n==457 else RD,worn=False)
            def pose(m,l=l,rr=rr,d=d):
                u=eo((m-455)/4); k=2.0-1.0*u; e=max(0,m-468); return dict(x=720+(x0+(l+rr)/2-720)*k*(1+e*.004)+d[0]*e*1.5,y=y0+h/2+d[1]*e*e*.16,s=k,r=d[2]*e*.8,a=.3+.7*u)
            draw(f,s,blur(pose,n,456,4),.5)
    add(456,490,fn)
obl(); shake(456,14,8)                                                                                                                                                                          # whole width, then it breaks apart into the black
GR=[cv2.GaussianBlur(RG.normal(0,1,(H,W)).astype(np.float32),(0,0),.75) for _ in range(6)]; GR=[(g/g.std())[...,None] for g in GR]
def dim(n):                                                     # the picture steps back a little while a big word lands
    d=0
    for n0,k,amt in [(36,7,.3),(177,9,.38),(286,14,.45),(456,14,.35)]:
        if n0<=n<n0+k+6: d=max(d,amt*(1 if n<n0+k else 1-(n-n0-k)/6))
    return 1-d
def frame(g,n):
    f=g.astype(np.float32); dx=dy=0
    for n0,amp,k in SHAKE:
        if n0<=n<n0+k: q=amp*(1-(n-n0)/k)**1.5; dx+=q*(1 if n%2 else -1); dy+=q*.7*(1 if (n//2)%2 else -1)
    if dx or dy: f=cv2.warpAffine(f,np.float32([[1.0,0,dx],[0,1.0,dy]]),(W,H),borderMode=cv2.BORDER_REFLECT_101)
    if FX.get(n)=='red': y=f@np.float32([.2126,.7152,.0722]); y=np.clip((y-22)/150,0,1)[...,None]; f=y*np.float32([236,26,26])+(1-y)*np.float32([70,2,4])
    else: f*=dim(n)
    for a,b,fn in L:
        if a<=n<b: fn(f,n)
    y=(f@np.float32([.2126,.7152,.0722]))[...,None]; f+=GR[(n*5+n//6)%6][::(1 if n%2 else -1)]*(1.4+2.*np.clip(1-abs(y/255-.4)*1.8,0,1))*(1 if n<470 else max(0,1-(n-470)/16))
    return np.clip(f,0,255).astype(np.uint8)
if __name__=='__main__':
    V=np.load('graded.npy',mmap_mode='r')
    if sys.argv[1]=='s':
        T=[cv2.resize(frame(V[n],n),(480,360),interpolation=cv2.INTER_AREA) for n in map(int,sys.argv[2:])]
        while len(T)%5: T.append(T[0]*0)
        for t,n in zip(T,sys.argv[2:]): cv2.putText(t,n,(4,352),0,.6,(255,255,0),2)
        cv2.imwrite('h.jpg',np.vstack([np.hstack(T[i:i+5]) for i in range(0,len(T),5)])[...,::-1],[1,90])
    else:
        a,b=map(int,sys.argv[2:4]); wr=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1440x1080','-r','30','-i','-','-vf','scale=in_range=pc:out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int+full_chroma_inp,format=yuv420p,setsar=1','-c:v','libx264','-threads','1','-profile:v','high','-preset','fast','-crf','17','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',f'hp{a:03d}.mp4'],stdin=subprocess.PIPE)
        for n in range(a,b): wr.stdin.write(frame(V[n],n).tobytes())
        wr.stdin.close(); print(a,'rc',wr.wait())
