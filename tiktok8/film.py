"""python3 film.py s <seconds..> -> h.jpg    python3 film.py f <second> -> one.png    python3 film.py r a b -> p/<a>.mp4   (frames, 24 fps)"""
import sys,cv2,numpy as np,subprocess
from type3 import *; from edl import E; import type3 as T3
FPS=24; F=lambda s:round(s*FPS); N=1080; SW,SH=1512,1134
# ------------------------------------------------ light: every shot clicks on; when somebody quits, it clicks off
ON=[.10,.75,.30,1.12,.85,1.06]; OFF=[.55,.16,.03]
SW_ON=[8.5,15.0,24.1,43.05]; SW_OFF=[8.13,20.87,23.07,42.67]
def lamp(n):
    g=1.
    for t in SW_ON:
        k=n-F(t)
        if 0<=k<len(ON): g*=ON[k]
    for t in SW_OFF:
        k=n-F(t)
        if 0<=k<12: g*=OFF[k] if k<len(OFF) else 0
    return g
PUSH=dict(hook=(1.0,1.045),eye=(1.045,1.0),clock=(1.0,1.045),spot=(1.0,1.04),sad=(1.,1.03),quit1=(1.,1.045),quit2=(1.045,1.),empty=(1.045,1.),viol=(1.,1.045),dj=(1.045,1.),world=(1.,1.05),moon=(1.,1.05),rise=(1.,1.05),end=(1.03,1.))
_c={}
def shot(n):
    for e in E:
        a,b=F(e[4]),F(e[5])
        if a<=n<b:
            if e[0] not in _c: _c.clear(); _c[e[0]]=np.load(f'sh/{e[0]}.npy',mmap_mode='r')
            g=_c[e[0]][n-a]; u=(n-a)/(b-a); z0,z1=PUSH.get(e[0],(1.0,1.03)); z=z0+(z1-z0)*u; s=W/SW*1.0*z; M=np.float32([[s,0,W/2-SW/2*s],[0,s,H/2-SH/2*s]])
            return cv2.warpAffine(g,M,(W,H),flags=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT).astype(np.float32)*lamp(n)
    return np.zeros((H,W,3),np.float32)
# ------------------------------------------------ extra moves that belong to this look
FL=[.0,.9,.15,1.15,.55,1.05,.9]
def flick(t,x,y,w,a,b,col=WH,right=False,slab=None,pad=(30,18),font=KF,late=0):     # word switches on like a lamp, with a short glow
    s=Sp(ink(t,font,fit(t,w,font)),col,slab,pad); cx=x-s.w/2 if right else x+s.w/2; cy=y+s.h/2; g=cv2.GaussianBlur(np.pad(s.a,60),(0,0),18); G=Sp(g,col*.8)
    def fn(f,n):
        k=n-a; q=FL[k] if k<len(FL) else 1; h=max(0,1.1-k*.09)*.5
        if h>0 and q>0 and slab is None: draw(f,G,[dict(x=cx,y=cy,a=h*q)],0)
        draw(f,s,[dict(x=x,y=cy,px=(1 if right else 0),s=1+.025*(1-np.exp(-k/40)),a=min(q,1))],.6)
    add(a,b,fn); return s.h
def track(t,x,y,w,a,b,col=WH,right=False,tr1=9):                                       # film-title move: letters slowly drift apart
    G,(h,w0)=glyphs(t,fit(t,w)); P=[(Sp(q[0],col),(q[1]+q[2])/2,j) for j,q in enumerate(G) if q]
    def fn(f,n):
        k=n-a; d=tr1*eo(k/(b-a+10)); o=min(1,(k+1)/5); x0=x-w0-d*(len(t)-1) if right else x
        for s,c,j in P: draw(f,s,[dict(x=x0+c+j*d,y=y+s.h/2,a=o)],.55)
    add(a,b,fn); return h
def letters(t,x,y,w,n0,end,col=WH,step=1.,right=False):                                # letters rise one after another from behind an edge
    G,(h,w0)=glyphs(t,fit(t,w)); x0=x-w0 if right else x
    for j,q in enumerate(G):
        if not q: continue
        s=Sp(q[0],col); tj=n0+j*step; c=(q[1]+q[2])/2
        def fn(f,n,s=s,tj=tj,c=c):
            if n+1>tj: draw(f,s,blur(lambda m:dict(x=x0+c,y=y+s.h/2+(1-back((m-tj+1)/5,1.4))*h*1.1),n,tj,5),.55,(y-14,y+h+12))
        add(int(np.floor(tj)),end,fn)
def glyphs(t,z):                                                                       # every letter alone on the same canvas (kerning kept, no slivers of the neighbour)
    a,B=ink(t,KF,z,0,True); o=[]; FT=ImageFont.truetype(KF,int(z*2)); P=60
    base=[]; x=0
    for i,c in enumerate(t): base.append(x); x+=FT.getlength(t[i:i+2])-FT.getlength(t[i+1:i+2]) if i+1<len(t) else FT.getlength(c)
    full=[]
    for c,bx in zip(t,base): im=Image.new('L',(int(x)+2*P,int(z*3.2))); ImageDraw.Draw(im).text((P+bx,int(z*2.4)),c,255,font=FT,anchor='ls'); full.append(np.array(im))
    m=np.max(full,0); ys=np.where(m.any(1))[0]; x0=np.where(m.any(0))[0][0]
    for q in full:
        xs=np.where(q.any(0))[0]
        if len(xs)==0: o.append(None); continue
        l,r=(xs[0]-x0)//2*2+x0,xs[-1]+1; r+=(r-l)%2; g=q[ys[0]:ys[0]+(ys[-1]-ys[0]+1)//2*2,l:r]; o.append((cv2.resize(g,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA).astype(np.float32)/255,(l-x0)/2,(r-x0)/2))
    return o,a.shape
def crash(t,y,w,a,b,col,cx=W/2):                                                       # comes from behind the camera, whole width
    s=Sp(ink(t,KF,fit(t,w)),col); add(a,b,lambda f,n: draw(f,s,blur(lambda m:dict(x=cx,y=y+s.h/2,s=(1.9-.9*eo((m-a+1)/5))*(1+.0016*(m-a)),a=.3+.7*eo((m-a+1)/5)),n,a,5),.6)); return s.h
def fall(t,x,y,w,a,cut,b,col=WH,right=False):                                          # stands, then loses its hold and drops when the light goes
    s=Sp(ink(t,KF,fit(t,w)),col); cx=x-s.w/2 if right else x+s.w/2; cy=y+s.h/2
    def pose(m): u=eo((m-a+1)/4); q=max(0,m-cut); return dict(x=cx,y=cy+q*q*2.6,s=1.3-.3*u,r=q*1.5,a=.3+.7*u)
    add(a,b,lambda f,n: draw(f,s,blur(pose,n,a,4) if n<=cut else blur(pose,n,n),.6)); return s.h
def hh(t,w): return ink(t,KF,fit(t,w)).shape[0]
def words(txt,s,x,y,end,step=3,**k): a=F(s); smalls([(w,a+i*step) for i,w in enumerate(txt.split())],x,y,F(end),**k)
g=20
# 1 hook: everything readable from the very first frame -----------------------------------------------------------
E0=F(2.75); X=64; w=600; y=64; HZ=(312,),(200,),(196,); hs=[hh(t,q) for t,q in zip(('STOP','GIVING UP','YOU LOVE.'),HZ)]
def hook():
    y=(H-(sum(hs)+g*3+44))//2; q=[Sp(ink('STOP',KF,fit('STOP',HZ[0])),RD),Sp(ink('GIVING UP',KF,fit('GIVING UP',HZ[1])),WH),Sp(ink('ON WHAT',SF,46,1.2),WH),Sp(ink('YOU LOVE.',KF,fit('YOU LOVE.',HZ[2])),RD)]
    def fn(f,n):
        yy=y
        for i,s in enumerate(q):
            hit=[0,7,14,21][i]; k=1+(.05*(1-eo((n+1)/6)) if i==0 else 0)+(.025*np.exp(-(n-hit)/4) if n>=hit and i else 0)+.0007*n; draw(f,s,[dict(x=64,y=yy+s.h/2,px=0,s=k)],.6); yy+=s.h+g+(4 if i>=1 else 0)
    add(0,E0,fn)
hook(); shake(0,9,7); shake(21,5,4)
# 2 waking up ---------------------------------------------------------------------------------------------------
words('IF IT’S THE',2.8,60,60,3.95,step=3); track('FIRST THING',W-60,H-60-hh('FIRST THING',820),820,F(3.2),F(3.95),right=True,tr1=6)
words('YOU THINK ABOUT',4.0,60,250,6.0,step=5); y=250+58; h=slide('WHEN',60,y,330,F(4.75),F(6.0),frm=-600).h; letters('WAKING UP,',60,y+h+g,640,F(5.0),F(6.0),step=1.2)
# 3 three hits --------------------------------------------------------------------------------------------------
words('YOU',6.0,60,H-60-hh('SHOULDN’T',700)-58,6.75); slam('SHOULDN’T',60,H-60-hh('SHOULDN’T',700),700,F(6.0)+2,F(6.75)); slam('EVER',W-60,90,640,F(6.75),F(7.5),RD,right=True,big=1.5); shake(F(6.75),10,6)
h=hh('GIVE UP',520); h2=hh('ON IT.',520); slam('GIVE UP',W-60,H-60-h-h2-g,520,F(7.5),F(8.25),right=True); slam('ON IT.',W-60,H-60-h2,520,F(7.5)+5,F(8.25),right=True); shake(F(7.5),9,5)
# 4 the quiz, in the dark ------------------------------------------------------------------------------------------
a,b=8.62,10.55; h=hh('WHO ARE YOU',860); y=560; flick('WHO ARE YOU',(W-ink('WHO ARE YOU',KF,fit('WHO ARE YOU',860)).shape[1])/2,y,860,F(a),F(b)); y+=h+g+6
z=fit('WHEN NO ONE’S WATCHING?',1240); w1=ink('WHEN',KF,z).shape[1]; w2=ink('NO ONE’S',KF,z).shape[1]; w3=ink('WATCHING?',KF,z).shape[1]; sp=z*.23; LW0=w1+w2+w3+2*sp; x0=(W-LW0)/2
flick('WHEN',x0,y,(z,),F(a)+9,F(b)); flick('NO ONE’S',x0+w1+sp,y,(z,),F(a)+14,F(b),RD); flick('WATCHING?',x0+LW0,y,(z,),F(a)+20,F(b),right=True)
b=15.0
def kind(name,l1,l2,t,x,y,right):
    w=dict(zip(['NICE GUY','OVERTHINKER','HOTHEAD','DREAMER'],[330,470,330,325]))[name]; h=flick(name,x,y,w,F(t),F(b),RD if 0 else WH,right=right)
    for i,l in enumerate((l1,l2)):
        s=Sp(ink(l,KF,52,1.4),np.float32([214,210,203])); cx=x-s.w/2 if right else x+s.w/2; add(F(t)+5+i*5,F(b),lambda f,n,s=s,cx=cx,yy=y+h+18+i*56+20,t0=F(t)+5+i*5: draw(f,s,[dict(x=cx+(1-eo((n-t0+1)/6))*(60 if right else -60),y=yy,a=eo((n-t0+1)/5))],.6))
kind('NICE GUY','LIKED BY EVERYONE.','RESPECTED BY NO ONE.',10.6,56,70,False); kind('OVERTHINKER','SEES EVERY MOVE.','MAKES NONE.',11.15,W-56,70,True)
kind('HOTHEAD','STRONG.','AND EASY TO CONTROL.',11.7,56,380,False); kind('DREAMER','BIG PLANS.','EVERY MONDAY.',12.25,W-56,380,True)
def centre(t,y,z,t0,b,col=WH,font=SF,step=None):
    s=Sp(ink(t,font,z,.8),col); add(F(t0),F(b),lambda f,n: draw(f,s,[dict(x=W/2,y=y+s.h/2+(1-eo((n-F(t0)+1)/7))*22,a=eo((n-F(t0)+1)/6))],.6)); return s.h
y=706; centre('FREE QUIZ. 2 MINUTES. 10 QUESTIONS.',y,43,12.95,b); y+=62
s=Sp(ink('GESHV1.COM',KF,fit('GESHV1.COM',760)),WH,RD,(34,16)); y4=y; add(F(13.25),F(b),lambda f,n,s=s: draw(f,s,blur(lambda m:dict(x=W/2,y=y4+s.h/2,sx=max(.02,back((m-F(13.25)+1)/6,1.3)),sy=1+.0012*(m-F(13.25))),n,F(13.25),6),.6)); y+=s.h+16
centre('SEE YOUR STRENGTH, YOUR WEAKNESS',y,41,13.65,b); centre('AND HOW PEOPLE USE IT ON YOU.',y+54,41,13.85,b)
# 5 what you love ----------------------------------------------------------------------------------------------
letters('ACTIVITIES,',W-60,H-70-hh('ACTIVITIES,',640),640,F(15.0)+2,F(15.9),right=True,step=.6); slide('OBJECTS,',60,70,560,F(15.9),F(16.8),frm=-700); h=hh('PEOPLE,',560)
slam('PEOPLE,',60,H-70-h-64,560,F(16.8),F(17.8),RD); words('WHATEVER IT IS.',17.15,60,H-70-40,17.8,step=3)
words('YOU SHOULDN’T',17.85,60,70,19.05,step=5); slide('JUST SAY',60,128,430,F(18.3),F(19.05),frm=-500)
# 6 quitting: the light goes -----------------------------------------------------------------------------------
h=hh('F**K IT.',560); y=470; fall('F**K IT.',60,y,560,F(19.05),F(20.87),F(21.25),RD); shake(F(19.05),10,6); words('THIS AIN’T',19.6,60,y+h+26,21.0,step=4); slide('MY THING.',60,y+h+26+56,480,F(19.95),F(21.0),frm=-500)
h=hh('F**K IT.',560); y=90; fall('F**K IT.',60,y,560,F(21.25),F(23.07),F(23.45),RD); shake(F(21.25),10,6); words('I’M',21.8,60,y+h+26,23.2); track('LEAVING IT.',60,y+h+26+56,560,F(22.05),F(23.2),tr1=12)
words('BECAUSE',23.55,60,520,24.1)
# 7 talent -----------------------------------------------------------------------------------------------------
X=W-60; flick('EVERYONE',X,250,680,F(24.35),F(27.2),right=True); y=250+hh('EVERYONE',680)+30; words('HAS A',25.0,X,y,27.2,step=6,right=True); y+=62; flick('TALENT.',X,y,680,F(25.5),F(27.2),RD,right=True)
words('AND IT WILL BE',27.3,60,H-60-hh('A PITY',560)-60,28.9,step=4); track('A PITY',60,H-60-hh('A PITY',560),560,F(27.95),F(28.9),RD,tr1=10)
words('IF THEY DON’T',28.95,X,H-60-hh('USE IT',560)-60,30.6,step=4,right=True); slam('USE IT',X,H-60-hh('USE IT',560),560,F(29.5),F(30.6),right=True)
words('AND',30.65,60,70,31.8); letters('SHOW IT',60,126,720,F(30.8),F(31.8),step=1.1); crash('TO THE WORLD.',H-60-hh('TO THE WORLD.',1240),1240,F(31.8),F(33.6),WH); shake(F(31.8),16,10)
# 8 one line of his book, one word per cut -----------------------------------------------------------------------
L5=['FEAR','ISN’T','A','STOP','SIGN.']; z=fit('FEAR ISN’T A STOP SIGN.',1240); ws=[ink(t,KF,z).shape[1] for t in L5]; gap=z*.25; x=64; hz=ink('FEAR',KF,z).shape[0]; y=H-70-hz
for t,wi,s in zip(L5,ws,[33.6,34.0,34.4,34.8,35.2]):
    slam(t,x,y,(z,),F(s),F(36.0),RD if t=='STOP' else WH,big=1.3,grow=0); shake(F(s),7,4); x+=wi+gap
# 9 everyone is special -------------------------------------------------------------------------------------------
words('EVERYONE IS',36.15,60,H-60-60-hh('SPECIAL.',620)-66,39.2,step=6); flick('SPECIAL.',60,H-60-60-hh('SPECIAL.',620),620,F(36.7),F(39.2),RD); words('IN THEIR OWN KIND OF WAY.',37.4,60,H-60-42,39.2,step=4)
# 10 he lifts his head ---------------------------------------------------------------------------------------------
words('IF YOU',39.3,64,250,42.8,step=5); y=308; h=slam('LOVE IT,',64,y,560,F(39.75),F(42.8)).h; y+=h+34; h=slam('NEVER',64,y,560,F(40.7),F(42.8),RD,big=1.5).h; shake(F(40.7),11,7); y+=h+g; slam('GIVE UP.',64,y,560,F(41.1),F(42.8)); shake(F(41.1),7,5)
# 11 end card -------------------------------------------------------------------------------------------------------
y=600; h=flick('WHO ARE YOU?',(W-ink('WHO ARE YOU?',KF,fit('WHO ARE YOU?',720)).shape[1])/2,y,720,F(43.2),N); y+=h+24; s2=Sp(ink('GESHV1.COM',KF,fit('GESHV1.COM',560)),WH,RD,(28,13)); add(F(43.6),N,lambda f,n,y=y: draw(f,s2,blur(lambda m:dict(x=W/2,y=y+s2.h/2,sx=max(.02,back((m-F(43.6)+1)/6,1.3)),sy=1),n,F(43.6),6),.6)); centre('FREE QUIZ. 2 MINUTES.',y+s2.h+18,41,43.85,45)
# small signature in every shot except the quiz and the end card
sig=Sp(ink('GESHV1',KF,46,3),WH); add(F(2.75),F(8.13),lambda f,n: draw(f,sig,[dict(x=W-46,y=52,px=1,a=.5)],.4)); add(F(15.0),F(42.67),lambda f,n: draw(f,sig,[dict(x=W-46,y=52,px=1,a=.5)],.4) if lamp(n)>0 and any(F(e[4])<=n<F(e[5]) for e in E) else None)
FX={F(31.8):'red',F(40.7):'red'}
def frame(n):
    f=shot(n); dx=dy=0
    for n0,amp,k in T3.SHAKE:
        if n0<=n<n0+k: q=.6*amp*(1-(n-n0)/k)**1.5; dx+=q*(1 if n%2 else -1); dy+=q*.7*(1 if (n//2)%2 else -1)
    if dx or dy: f=cv2.warpAffine(f,np.float32([[1,0,dx],[0,1,dy]]),(W,H),borderMode=cv2.BORDER_REFLECT_101)
    if F(12.6)<=n<F(15.0): f*=1-DK*min(1,(n-F(12.6))/10)                 # bottom steps back behind the offer
    if FX.get(n): y=np.clip(((f@np.float32([.2126,.7152,.0722]))-10)/150,0,1)[...,None]; f=y*np.float32([214,24,34])+(1-y)*np.float32([44,2,6])
    for a,b,fn in T3.L:
        if a<=n<b: fn(f,n)
    return np.clip(f+RGD[(n*7)%8],0,255).astype(np.uint8)
DK=(np.clip((np.arange(H)-430)/330,0,1)**1.3*.74)[:,None,None].astype(np.float32)
RGD=[np.random.default_rng(i).uniform(0,1,(H,W,1)).astype(np.float32) for i in range(8)]     # half a level of dither: no banding in the dark, no visible grain
if __name__=='__main__':
    if sys.argv[1]=='s':
        T=[]
        for t in sys.argv[2:]: q=cv2.resize(frame(F(float(t))),(480,360),interpolation=cv2.INTER_AREA); cv2.putText(q,t,(4,352),0,.5,(255,255,0),1); T.append(q)
        while len(T)%5: T.append(T[0]*0)
        cv2.imwrite('h.jpg',np.vstack([np.hstack(T[i:i+5]) for i in range(0,len(T),5)])[...,::-1],[1,90])
    elif sys.argv[1]=='f': cv2.imwrite('one.png',frame(F(float(sys.argv[2])))[...,::-1])
    else:
        a,b=map(int,sys.argv[2:4]); wr=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1440x1080','-r','24','-i','-','-vf','scale=in_range=pc:out_color_matrix=bt709:out_range=tv:flags=bicubic+accurate_rnd+full_chroma_int+full_chroma_inp,format=yuv420p,setsar=1','-c:v','libx264','-threads','1','-profile:v','high','-preset','fast','-crf','15','-x264-params','aq-mode=3:aq-strength=1.1:deblock=-1,-1','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',f'p/{a:04d}.mp4'],stdin=subprocess.PIPE)
        for n in range(a,b): wr.stdin.write(frame(n).tobytes())
        wr.stdin.close(); print(a,'rc',wr.wait())
