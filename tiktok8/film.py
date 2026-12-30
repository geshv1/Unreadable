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
# ------------------------------------------------ type: hard capitals = the hard words, flowing italic = what you love, wide small capitals = the rest
import copy
CF,IF,WF=KF,'f3/playfair-italic-600.ttf','f3/archivo-wide-620.ttf'; SMZ,STR=33,3.2
INK=dict(w=((255,252,245),(208,205,200)),r=((236,40,54),(158,12,30)),s=((236,232,224),(222,218,210)))          # top and bottom colour: letters are lit from above like the people
def art(t,font,z,col='w',tr=0):
    a=ink(t,font,z,tr); s=Sp(a,WH,worn=False); h=s.c.shape[0]; v=np.linspace(0,1,h)[:,None,None]**1.15; s.c=np.broadcast_to(np.float32(INK[col][0])*(1-v)+np.float32(INK[col][1])*v,s.c.shape).astype(np.float32).copy(); return s
def halo(s,k=22):
    p=70; a=np.pad(s.a[::2,::2],p//2); g=Sp(cv2.resize(cv2.GaussianBlur(a,(0,0),k/2),None,fx=2,fy=2),np.float32(s.c[s.c.shape[0]//3,s.c.shape[1]//2]),worn=False); return g
sm=lambda u:(lambda q:q*q*(3-2*q))(np.clip(u,0,1))
def beam(s,pos,wd=.16,mask=False,gain=.85):                      # light passes over the letters (pos 0..1 along the word); mask=True also uncovers them
    q=copy.copy(s); h,w=s.a.shape; X=np.arange(w)[None]/w+(np.arange(h)[:,None]/h-.5)*-.10*h/w*2; b=np.exp(-((X-pos)/wd)**2)[...,None]*gain; T=np.float32([255,112,92]) if s.c[s.c.shape[0]//2,s.c.shape[1]//2,1]<90 else np.float32([255,252,244]); q.c=s.c+(T-s.c)*b.astype(np.float32)
    if mask: q.a=(s.a*sm((pos+.02-X)/(wd*.9)+.5)).astype(np.float32)
    return q
def put(t,kind,z,x,y,a,b,col='w',an='l',move='sweep',cut=None,glow=.30,sheen=None,late=None):   # y = top of the ink; an = l / r / c
    font=dict(c=CF,i=IF,s=WF)[kind]; tr=STR if kind=='s' else 0; s=art(t,font,z,col if kind!='s' or col!='w' else 's',tr); a,b=F(a) if isinstance(a,float) else a,F(b) if isinstance(b,float) else b
    px=dict(l=0,r=1,c=.5)[an]; cy=y+s.h/2; G=halo(s,26 if kind!='s' else 10); gp=lambda k,o:dict(x=x+(.5-px)*s.w,y=cy,s=k,a=o); sh0=sheen if sheen is not None else a+30
    def fn(f,n):
        k=n-a; q=s; o=1.; zo=1+.018*(1-np.exp(-k/45)); dx=dy=0; r=0; bl=[0]
        if move=='sweep' and k<11: q=beam(s,-.12+1.3*eo((k+1)/11)**.8,.15,True)
        elif move=='flick': o=min(1,FL[k]) if k<len(FL) else 1
        elif move=='focus' and k<9:
            u=sm((k+1)/9); sg=(1-u)*15; q=copy.copy(s); p=int(sg*2)+1
            if sg>.4: q.a=cv2.GaussianBlur(s.a,(0,0),sg); 
            o=min(1,.25+u); zo*=1+.10*(1-u)
        elif move=='rise' and k<9: u=eo((k+1)/9); dy=(1-u)*46; o=u; bl=[0]
        elif move=='push' and k<7: u=eo((k+1)/6); zo*=1.28-.28*u; o=.3+.7*u
        if cut is not None and n>cut: d=n-cut; dy+=d*d*2.4; r=d*1.4
        if 0<=n-sh0<16 and kind!='s': q=beam(q,-.15+1.3*(n-sh0)/15,.11,False,.7)
        if glow and o>0 and not (cut is not None and n>cut): draw(f,G,[gp(zo,glow*o*(1.6-.6*min(1,k/14)) if move!='sweep' or k>8 else glow*o*k/9)],0)
        draw(f,q,[dict(x=x+dx,y=cy+dy,px=px,s=zo,r=r,a=o)],.55 if kind!='s' else .5)
    add(a,b,fn); return s.h,s.w
FL=[.0,.85,.15,1.1,.5,1.,.88]
def size(t,kind,z): a=ink(t,dict(c=CF,i=IF,s=WF)[kind],z,STR if kind=='s' else 0); return a.shape
def small(t,x,y,a,b,an='l',z=SMZ,step=3,col='w'):                   # small line, words light up one after another
    s=art(t,WF,z,'s',STR); W0=s.w; x0=x-dict(l=0,r=1,c=.5)[an]*W0; F0=ImageFont.truetype(WF,int(z*2)); pos=0; A=F(a); B=F(b)
    ws=t.split(' '); cur=0; _,Bx=ink(t,WF,z,STR,True); i=0
    for j,w in enumerate(ws):
        l=max(int(Bx[i][0])-1,0); r=min(int(Bx[i+len(w)-1][1])+1,W0); i+=len(w)+1; q=Sp(ink(t,WF,z,STR)[:,l:r],np.float32([238,234,226]),worn=False); t0=A+j*step
        add(t0,B,lambda f,n,q=q,cx=x0+(l+r)/2,t0=t0: draw(f,q,[dict(x=cx,y=y+s.h/2+(1-eo((n-t0+1)/7))*12,a=eo((n-t0+1)/6))],.6))
    return s.h
L=64; R=W-64
# 1 hook ---------------------------------------------------------------------------------------------------------------
def hook():
    a1,a2,a3,a4=art('STOP',CF,318,'w'),art('GIVING UP',CF,196,'w'),art('ON WHAT',WF,38,'s',STR),art('you love.',IF,248,'r'); P=[(a1,L,150),(a2,L,150+a1.h+22)]; y3=P[1][2]+a2.h+30; P+=[(a3,L+4,y3),(a4,L-6,y3+a3.h+4)]; Gs=[halo(s,26) for s,_,_ in P]
    def fn(f,n):
        for i,((s,x,y),G) in enumerate(zip(P,Gs)):
            k=1+(.05*(1-eo((n+1)/7)) if i==0 else 0)+.018*(1-np.exp(-n/40)); q=s; t0=[2,8,0,17][i]
            if i!=2 and 0<=n-t0<17: q=beam(s,-.15+1.3*(n-t0)/16,.13,False,.8 if i==3 else .45)
            if i!=2: draw(f,G,[dict(x=x+s.w/2,y=y+s.h/2,s=k,a=.22 if i<3 else .34)],0)
            draw(f,q,[dict(x=x,y=y+s.h/2,px=0,s=k)],.6)
    add(0,F(2.75),fn)
hook(); shake(0,7,6)
# 2 waking up ------------------------------------------------------------------------------------------------------------
small('IF IT’S THE',L,64,2.8,3.95); h,_=size('first thing','i',210); put('first thing','i',210,R,H-58-h,3.2,3.95,an='r',move='focus')
small('YOU THINK ABOUT WHEN',L,250,4.0,6.0,step=4); put('waking','i',216,L-6,312,4.75,6.0,move='sweep'); put('up,','i',216,L+150,312+178,5.1,6.0,move='sweep')
# 3 three hits
h,_=size('SHOULDN’T','c',206); small('YOU',L,H-64-h-52,6.0,6.75); put('SHOULDN’T','c',206,L,H-64-h,F(6.0)+2,F(6.75),move='push'); put('ever','i',400,R,92,6.75,7.5,'r','r','focus',sheen=F(7.0)); shake(F(6.75),7,5)
h,_=size('ON IT.','c',206); put('GIVE UP','c',206,R,H-64-2*h-22,7.5,8.25,an='r',move='push'); put('ON IT.','c',206,R,H-64-h,F(7.5)+5,F(8.25),an='r',move='push')
# 4 the quiz, in the dark
b=10.55; put('WHO ARE YOU','c',196,W/2,560,8.62,b,an='c',move='flick'); y=560+size('WHO ARE YOU','c',196)[0]+30
def question(y=y):
    a,B=ink('when no one’s watching?',IF,114,0,True); s=art('when no one’s watching?',IF,114); r=art('when no one’s watching?',IF,114,'r'); l0,r0=int(B[5][0])-3,int(B[12][1])+5; s.c[:,l0:r0]=r.c[:,l0:r0]; G=halo(s,20); A=F(8.62)+10
    def fn(f,n): k=n-A; q=beam(s,-.12+1.3*eo((k+1)/20)**.8,.10,True) if k<20 else s; draw(f,G,[dict(x=W/2,y=y+s.h/2,a=.26*min(1,k/20))],0); draw(f,q,[dict(x=W/2,y=y+s.h/2,s=1+.018*(1-np.exp(-k/45)))],.6)
    add(A,F(b),fn)
question(); b=15.0
def kind(name,l1,l2,t,x,y,an,turn):
    s,r=art(name,IF,96),art(name,IF,96,'r'); G,GR=halo(s,20),halo(r,24); px=0 if an=='l' else 1; t0=F(t); u0=F(12.55)+turn*7; base=y+78
    asc=ink(name,IF,96).shape[0]; top=base-ink(name.replace('y','v').replace('Guy','Guv'),IF,96).shape[0]
    def fn(f,n):
        k=n-t0; o=min(1,FL[k]) if k<len(FL) else 1; hot=np.clip(1-abs(n-u0-4)/6,0,1); zo=1+.05*hot
        draw(f,G if hot<.5 else GR,[dict(x=x+(.5-px)*s.w,y=top+s.h/2,s=zo,a=o*(.24+.5*hot))],0); draw(f,s,[dict(x=x,y=top+s.h/2,px=px,s=zo,a=o)],.6)
        if hot>0: draw(f,r,[dict(x=x,y=top+s.h/2,px=px,s=zo,a=o*hot)],0)
    add(t0,F(b),fn)
    for i,l in enumerate((l1,l2)):
        q=Sp(ink(l,CF,50,1.8),np.float32([226,222,214]),worn=False); add(t0+5+i*5,F(b),lambda f,n,q=q,i=i,t1=t0+5+i*5: draw(f,q,[dict(x=x+(2 if an=='l' else -2),y=base+34+i*54+18+(1-eo((n-t1+1)/7))*12,px=px,a=eo((n-t1+1)/6))],.6))
kind('Nice Guy','LIKED BY EVERYONE.','RESPECTED BY NO ONE.',10.6,L,64,'l',0); kind('Overthinker','SEES EVERY MOVE.','MAKES NONE.',11.1,R,64,'r',1)
kind('Hothead','STRONG.','AND EASY TO CONTROL.',11.6,L,372,'l',2); kind('Dreamer','BIG PLANS.','EVERY MONDAY.',12.1,R,372,'r',3)
def url(y,z,t0,b):
    a=ink('GESHV1.COM',CF,z,2); h,w=a.shape; px,py=36,18; al=np.ones((h+2*py,w+2*px),np.float32); v=np.linspace(0,1,h+2*py)[:,None,None]; c=np.float32([214,26,40])*(1-v)+np.float32([138,10,24])*v; c=np.repeat(c,w+2*px,1); m=np.zeros_like(al); m[py:py+h,px:px+w]=a; c=c+(np.float32([255,250,242])-c)*m[...,None]
    s=Sp(al,WH,worn=False); s.c=np.pad(c.astype(np.float32),((2,2),(2,2),(0,0)),mode='edge'); G=halo(s,34); T0=F(t0)
    def fn(f,n):
        k=n-T0; q=s; e=max(.02,sm((k+1)/8)); c0=(k-12)%44
        if k>=12 and c0<18: q=beam(s,-.15+1.3*c0/17,.10,False,.5)
        draw(f,G,[dict(x=W/2,y=y+s.h/2,sx=e,sy=1,a=.45*e)],0); draw(f,q,[dict(x=W/2,y=y+s.h/2,sx=e,sy=1)],.6)
    add(T0,F(b),fn); return s.h
small('FREE QUIZ. 2 MINUTES. 10 QUESTIONS.',W/2,722,13.0,b,'c',36,step=2); h=url(774,176,13.35,b); small('SEE YOUR STRENGTH, YOUR WEAKNESS',W/2,774+h+24,13.75,b,'c',34,step=1); small('AND HOW PEOPLE USE IT ON YOU.',W/2,774+h+72,13.95,b,'c',34,step=1)
# 5 what you love
h,_=size('activities,','i',210); put('activities,','i',210,R,H-52-h,F(15.0)+3,F(15.9),an='r',move='sweep'); put('objects,','i',220,L-4,60,15.9,16.8,move='sweep'); h,_=size('people,','i',240); put('people,','i',240,L-4,H-124-h,16.8,17.8,'r',move='focus',sheen=F(17.2)); small('WHATEVER IT IS.',L,H-92,17.15,17.8)
small('YOU SHOULDN’T',L,70,17.85,19.05,step=5); put('JUST SAY','c',168,L,122,18.3,19.05,move='rise')
# 6 quitting: the light goes
y=440; h,_=size('F**K IT.','c',236); put('F**K IT.','c',236,L,y,19.05,21.25,'r',move='push',cut=F(20.87)); shake(F(19.05),6,5); small('THIS AIN’T',L,y+h+30,19.6,21.0,step=4); put('MY THING.','c',150,L,y+h+82,19.95,21.0,move='rise')
y=84; put('F**K IT.','c',236,L,y,21.25,23.45,'r',move='push',cut=F(23.07)); shake(F(21.25),6,5); small('I’M',L,y+h+30,21.8,23.2); put('LEAVING IT.','c',150,L,y+h+82,22.05,23.2,move='rise'); small('BECAUSE',W/2,522,23.5,24.1,'c')
# 7 talent
h,_=size('EVERYONE','c',176); put('EVERYONE','c',176,R,250,24.35,27.2,an='r',move='flick'); small('HAS A',R,250+h+30,25.0,27.2,'r',step=6); put('talent.','i',300,R+4,250+h+74,25.5,27.2,'r','r','sweep',sheen=F(26.3))
h,_=size('a pity','i',270); small('AND IT WILL BE',L,H-60-h-36,27.3,28.9,step=4); put('a pity','i',270,L-4,H-50-h,27.95,28.9,'r',move='focus',sheen=F(28.4))
h,_=size('USE IT','c',216); small('IF THEY DON’T',R,H-64-h-54,28.95,30.6,'r',step=4); put('USE IT','c',216,R,H-64-h,29.5,30.6,an='r',move='push')
small('AND',L,66,30.65,31.8); put('show it','i',222,L-4,112,30.85,31.8,move='sweep'); h,_=size('to the world.','i',228); put('to the world.','i',228,W/2,H-58-h,31.8,33.6,an='c',move='focus',glow=.5,sheen=F(32.3)); shake(F(31.8),9,8)
# 8 his book line, one word per cut
L5=['FEAR','ISN’T','A','STOP','SIGN.']; z=166; x=L; y=H-68-size('FEAR','c',z)[0]
for t,s in zip(L5,[33.6,34.0,34.4,34.8,35.2]): _,w=put(t,'c',z,x,y,s,36.0,'r' if t=='STOP' else 'w',move='push',sheen=F(35.3)+int((x-L)/90)); x+=w+z*.26
# 9 special
h,_=size('special.','i',290); y=H-136-h; small('EVERYONE IS',L,y+4,36.15,39.2,step=6); put('special.','i',290,L-6,y+22,36.7,39.2,'r',move='sweep',sheen=F(37.9)); small('IN THEIR OWN KIND OF WAY.',L,H-80,37.4,39.2,step=4)
# 10 he lifts his head
small('IF YOU',L,232,39.3,42.8,step=5); put('love it,','i',240,L-6,268,39.75,42.8,move='sweep'); y=268+238; h,_=put('NEVER','c',250,L,y,40.7,42.8,'r',move='push',sheen=F(41.6)); shake(F(40.7),7,6); put('GIVE UP.','c',196,L,y+h+24,41.1,42.8,move='push',sheen=F(41.9))
# 11 end card
h,_=put('WHO ARE YOU?','c',176,W/2,600,43.2,45.0,an='c',move='flick'); h2=url(600+h+34,140,43.55,45.0); small('FREE QUIZ. 2 MINUTES.',W/2,600+h+34+h2+24,43.85,45.0,'c',36,step=2)
sig=Sp(ink('GESHV1',KF,40,6),WH,worn=False)
for a,b in ((2.75,8.13),(15.0,42.67)): add(F(a),F(b),lambda f,n: draw(f,sig,[dict(x=R,y=50,px=1,a=.42)],.4) if lamp(n)>0 and any(F(e[4])<=n<F(e[5]) for e in E) else None)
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
