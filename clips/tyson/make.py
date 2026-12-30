"""python3 make.py s <frames>  -> w.png + full<n>.png      sh build.sh -> out.mp4 (his picture and sound, new captions)"""
import cv2,numpy as np,subprocess,sys
from PIL import Image,ImageDraw,ImageFont
cv2.setNumThreads(2); W,H=1440,1080; CX,CY_,CW,CH=20,4,1392,1044; FT='fonts/libre-caslon-condensed-700-normal.ttf'
PAPER=np.float32([240,236,227]); RED=np.float32([178,36,34]); X=112; SM,BG=54,156; FS,FB=ImageFont.truetype(FT,SM*2),ImageFont.truetype(FT,BG*2)
# from, brightness curve (lower=brighter), centre of light x,y, colour
SHOTS=[(0,.71,650,430,.40),(100,1.55,820,560,.40),(118,.86,800,520,.44),(163,1.15,760,520,.34),(207,.71,650,430,.40),(310,1.12,900,560,.40),(356,.92,800,480,.44),(400,.71,650,430,.40)]
# block: start,end, small lines above [(word,frame)..], key [(word,frame)..], small below, pen stroke frame
B=[(1,27,[[('let',1),('him',6),('do',10)]],[('something',14)],[('about',20),('it',25)],0),
 (27,53,[[('we',27),('gonna',31)]],[('fight',36)],[('anyway',44)],37),
 (53,89,[[('so',53),('why',56),('does',61),('it',66)]],[('matter?',70)],[],0),
 (89,106,[[('do',89),('you',92)]],[('think',96),('so?',101)],[],0),
 (106,121,[],[('what?',106)],[],0),
 (121,141,[[('I’ll',121),('say',129)]],[('something',134)],[],0),
 (141,177,[[('even',141)]],[('more',147)],[('intense',152)],0),
 (177,203,[],[('f**k',177),('’em',177)],[],0),
 (203,265,[[('do',203),('you',209),('think',211)],[('you',216),('could',220)]],[('beat',222)],[('Lennox',228),('Lewis,',240),('Mike?',248)],0),
 (265,310,[[('I',265),('know',272),('I',277),('could',281)]],[('kill',284)],[('him',293)],285),
 (313,353,[[('let’s',313),('leave',320),('it',325)]],[('like',327),('that',334)],[],0),
 (353,389,[[('I',353),('don’t',359),('know',365)],[('about',367)]],[('all',371),('that',373)],[('beating',379)],0),
 (389,427,[[('all',389),('that',392)]],[('decision',396)],[('stuff',412)],0),
 (427,496,[[('I',427),('know',433),('I',437),('could',439)],[('beat',443),('him',447),('to',452)]],[('oblivion',456)],[],458)]
BASE=640
def word(t,f,x,y):
    im=Image.new('L',(W*2,H*2)); ImageDraw.Draw(im).text((x*2,y*2),t,255,font=f,anchor='ls'); a=cv2.resize(np.array(im),(W,H),interpolation=cv2.INTER_AREA); return a.astype(np.float32)/255
def line(ws,f,y,out,asc=False):
    x=X+(0 if f is FB else 4); sp=f.getlength(' ')/2*.92
    if f is FB: x-=f.getbbox(ws[0][0],anchor='ls')[0]/2-2
    for t,n in ws: out.append((n,word(t,f,x,y))); x+=f.getlength(t)/2+sp
    return x-sp
def stroke(x0,x1,y,seed):                                     # one pass of a flat marker: uneven, a little uphill, dry at the end
    r=np.random.default_rng(seed); n=int((x1-x0)*3); u=np.linspace(0,1,n); wob=np.interp(u,np.linspace(0,1,7),r.normal(0,2.2,7)); px=x0+(x1-x0)*u; py=y-7*u+4*np.sin(u*2.6+seed)+wob; th=(3.2+2.4*np.sin(np.pi*np.clip(u*1.15,0,1))**.7)*np.interp(u,[0,.03,.85,1],[.55,1,.9,.25])+np.interp(u,np.linspace(0,1,40),r.normal(0,.35,40))
    A=np.zeros((H*2,W*2),np.uint8); T=np.zeros((H,W),np.float32)
    for a,b,c in zip(px,py,th): cv2.ellipse(A,(int(a*2),int(b*2)),(max(int(c*1.1),1),max(int(c*2),1)),12,0,360,255,-1)
    A=cv2.resize(A,(W,H),interpolation=cv2.INTER_AREA).astype(np.float32)/255; g=cv2.GaussianBlur(r.normal(0,1,(H,W)).astype(np.float32),(0,0),6,sigmaY=.7); g/=g.std(); dry=np.clip((np.arange(W)-x0)/(x1-x0),0,1)[None]; A*=np.clip(1.15-np.clip(g-1.1+dry*1.1,0,1)*.8,.25,1); return np.clip(A,0,1)
ART=[]
for i,(a,b,up,key,lo,pen) in enumerate(B):
    BASE=506 if 121<=a<203 else 640                     # ring shots: right over the old captions
    L=[]; tall=any(c in t for t,_ in key for c in 'tdfklbh’'); top=BASE-(int(BG*.76) if tall else int(BG*.53))-20
    for j,l in enumerate(up[::-1]): line(l,FS,top-j*int(SM*1.02),L)
    xe=line(key,FB,BASE,L); 
    if lo: line(lo,FS,BASE+int(SM*(1.28 if not pen else 1.62)),L)
    st=(pen,stroke(X-6,xe+14,BASE+27,i),xe) if pen else None; s=sum(m for _,m in L); ys=np.where(s.any(1))[0]; y0,y1=ys[0]-50,min(H,ys[-1]+60)
    ART.append((a,b,y0,y1,[(n,m[y0:y1]) for n,m in L],st and (st[0],st[1][y0:y1],st[2])))
yy,xx=np.mgrid[:H,:W].astype(np.float32); VG=[1-.62*np.clip((np.hypot((xx-x)/(W*.62),(yy-y)/(H*.74))-.42)/.95,0,1)**1.3 for _,_,x,y,_ in SHOTS]
t=np.arange(256)/255.; LU=[(np.interp(t**g,[0,.04,.12,.3,.55,.8,1],[.012,.034,.108,.30,.57,.80,.945])*255).astype(np.float32) for _,g,*_ in SHOTS]
LW=np.float32([.2126,.7152,.0722]); RG=np.random.default_rng(4); GR=[cv2.GaussianBlur(RG.normal(0,1,(H,W)).astype(np.float32),(0,0),.75) for _ in range(6)]; GR=[(g/g.std())[...,None] for g in GR]
def frame(f,n,gain):
    f=cv2.resize(f[CY_:CY_+CH,CX:CX+CW],(W,H),interpolation=cv2.INTER_LANCZOS4).astype(np.float32); k=max(i for i,h in enumerate(SHOTS) if h[0]<=n); s=SHOTS[k][4]
    y=(f@LW)[...,None]; c=f-y; blue=np.clip((f[...,2:3]-np.maximum(f[...,:1],f[...,1:2]))/60,0,1); y2=y+.55*np.clip(y-cv2.GaussianBlur(y,(0,0),1.6)[...,None],-14,14)+.16*(y-cv2.GaussianBlur(y,(0,0),22)[...,None])
    yi=np.clip(y2,0,255); yo=np.interp(yi[...,0],np.arange(256),LU[k]).astype(np.float32)[...,None]; f=yo+c*s*(1-.55*blue)*np.clip((yo+12)/(yi+12),.6,1.5)+np.float32([1.5,0,-2.]); f*=VG[k][...,None]
    f+=GR[(n*5+n//6)%6][::(1 if n%2 else -1)]*(1.6+2.2*np.clip(1-abs(yo/255-.4)*1.8,0,1))*min(1,gain)
    for a,b,y0,y1,ws,st in ART:
        if not a<=n<b: continue
        A=np.zeros((y1-y0,W),np.float32)
        for m,art in ws:
            if n>=m: A=np.maximum(A,art*(.6 if n==m and m>a else 1.))
        sh=np.clip(cv2.GaussianBlur(A,(0,0),16)*.75+cv2.GaussianBlur(A,(0,0),5)*.45,0,.62)[...,None]; g=min(1,gain**.8); p=f[y0:y1]; p*=1-sh; A=A[...,None]*.97; p+=(PAPER*g-p)*A
        if st and n>=st[0]:
            q=min((n-st[0]+1)/6,1); q=1-(1-q)**2; e=X-6+(st[2]+20-X)*q; m=(st[1]*np.clip((e-np.arange(W))/14,0,1)[None])[...,None]*.94; p+=(RED*g-p)*m
        f[y0:y1]=p
    return np.clip(f,0,255).astype(np.uint8)
if __name__=='__main__':
    G=np.load('clean.npy',mmap_mode='r'); still=list(map(int,sys.argv[2:])) if sys.argv[1]=='s' else None; P0,P1=map(int,sys.argv[2:4]) if not still else (0,496)
    rd=subprocess.Popen(['ffmpeg','-v','error','-i','in.mov','-an','-vf','scale=in_color_matrix=bt709:in_range=tv:out_range=pc:flags=bicubic+accurate_rnd+full_chroma_int+full_chroma_inp,format=rgb24','-f','rawvideo','-'],stdout=subprocess.PIPE,bufsize=1432*1080*3)
    if not still: wr=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1440x1080','-r','30','-i','-','-vf','scale=in_range=pc:out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int+full_chroma_inp,format=yuv420p,setsar=1','-c:v','libx264','-threads','2','-profile:v','high','-preset','fast','-crf','16','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',f'part{P0}.mp4'],stdin=subprocess.PIPE)
    T=[]; ref=None
    for n in range(496):
        b=rd.stdout.read(1432*1080*3)
        if len(b)<1432*1080*3: break
        if still and n not in still and n!=450: continue
        f=np.frombuffer(b,np.uint8).reshape(1080,1432,3).copy(); lv=float(np.median(f[:,560:]))+.01
        if n==450: ref=float(f[:,560:].mean())
        gain=1. if n<455 else min(1.,float(f[:,560:].mean())/ref)
        if still and n not in still: continue
        if not still and not P0<=n<P1: continue
        f[240:660,110:500]=G[n][...,::-1]; f=frame(f,n,gain)
        if still: cv2.imwrite(f'full{n}.png',f[...,::-1]); T.append(cv2.resize(f,(600,450),interpolation=cv2.INTER_AREA)); print(n,round(f.mean()),end=' ')
        else: wr.stdin.write(f.tobytes())
    rd.kill()
    if still:
        while len(T)%4: T.append(T[0]*0)
        cv2.imwrite('w.jpg',np.vstack([np.hstack(T[i:i+4]) for i in range(0,len(T),4)])[...,::-1])
    else: wr.stdin.close(); print('rc',wr.wait())
