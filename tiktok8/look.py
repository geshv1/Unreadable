"""python3 look.py s -> look.jpg (middle of every shot)   python3 look.py r <names..> -> sh/<name>.npy (graded, 1512x1134, no text)"""
import cv2,numpy as np,subprocess,sys
from edl import E
cv2.setNumThreads(1); W,H=1512,1134; FPS=24
#        exposure, light centre x,y, light width, height, darkness outside, keep-colour
P=dict(hook=(1.3,.68,.42,.52,.75,.86,.16),eye=(.78,.5,.55,.5,.6,.9,.10),clock=(.95,.72,.55,.5,.6,.85,.12),hit1=(1.0,.6,.45,.6,.7,.8,.16),hit2=(1.15,.6,.6,.6,.6,.8,.12),hit3=(.95,.5,.45,.6,.75,.85,.16),
 spot=(1.3,.5,.5,.9,1.,.4,.04),act=(.95,.5,.6,.5,.65,.85,.08),obj=(1.5,.5,.5,.7,.8,.6,.05),ppl=(.98,.45,.45,.55,.65,.88,.16),sad=(.85,.6,.4,.5,.65,.92,.10),quit1=(1.75,.55,.55,.6,.65,.75,.10),quit2=(.72,.45,.45,.5,.5,.9,.14),
 empty=(1.15,.35,.4,.8,.95,.6,.04),viol=(1.25,.45,.45,.7,.8,.7,.04),dj=(1.05,.5,.6,.9,.9,.6,.34),world=(.95,.5,.5,.9,.95,.6,.42),m1=(1.2,.5,.4,.6,.7,.8,.16),m2=(1.0,.55,.55,.6,.7,.8,.04),m3=(.95,.5,.6,.5,.65,.85,.08),m4=(1.15,.5,.45,.6,.7,.8,.16),m5=(1.6,.5,.5,.65,.7,.75,.14),m6=(1.45,.55,.6,.55,.65,.8,.08),
 moon=(.86,.5,.30,.50,.52,.97,.02),rise=(1.35,.68,.40,.52,.75,.84,.16),end=(1.3,.5,.5,.9,1.,.4,.04))
LW=np.float32([.2126,.7152,.0722]); yy,xx=np.mgrid[:H,:W].astype(np.float32); xx/=W; yy/=H
def light(p):
    _,x,y,rx,ry,d,_=p; r=np.hypot((xx-x)/rx,(yy-y)/ry); v=1-d*np.clip((r-.45)/.95,0,1)**1.35; return cv2.GaussianBlur(v,(0,0),30)[...,None]
C=np.interp(np.arange(0,2.001,.001),[0,.03,.10,.25,.45,.70,.95,1.4,2.],[.010,.014,.052,.190,.405,.665,.855,.94,.96]).astype(np.float32)
def grade(f,p,V):
    f=f.astype(np.float32)/255; y=(f@LW)[...,None]; mx=f.max(2); mn=f.min(2); s=(mx-mn)/(mx+1e-3); r,g,b=f[...,0],f[...,1],f[...,2]
    hue=np.where(mx==r,(g-b)/(mx-mn+1e-3)*60,180); red=np.clip((s-.58)/.16,0,1)*np.clip((17-np.abs(hue+2))/9,0,1)*np.clip((mx-.10)/.15,0,1)
    red=cv2.GaussianBlur(red.astype(np.float32),(0,0),2.2)[...,None]
    y=y*p[0]*V; k=np.clip((y*1000),0,2000).astype(np.int32); L=C[k]
    q=cv2.resize(np.clip(L-.55,0,1)[...,0],(W//6,H//6),interpolation=cv2.INTER_AREA); L=L+cv2.resize(cv2.GaussianBlur(q,(0,0),9),(W,H))[...,None]*.38          # soft bloom, like a lens
    tint=np.float32([.965,.99,1.045])*(1-np.clip(L*1.5,0,1))+np.float32([1.03,1.0,.945])*np.clip(L*1.5,0,1); c=(f-(f@LW)[...,None])*p[0]*V
    o=L*tint+c*p[6]*.9; R=np.concatenate([L*1.75+.02,L*.20,L*.26],2); o=o*(1-red*.92)+R*red*.92
    return np.clip(o*255,0,255).astype(np.uint8)
def frames(e):
    n,i,q,t,a,b,ox,o=e; N=round(b*FPS)-round(a*FPS); w,h=map(int,subprocess.run(['ffprobe','-v','error','-select_streams','v','-show_entries','stream=width,height','-of','csv=p=0',f'src/{i}.mp4'],capture_output=True,text=True).stdout.strip().split(',')[:2]); cw=int(h*4/3); fps=24
    r=subprocess.run(['ffmpeg','-v','error','-threads','2','-ss',str(t),'-i',f'src/{i}.mp4','-frames:v',str(N),'-vf',f'crop={cw}:{h}:{int(ox*w)}:0,scale={W}:{H}:flags=lanczos+accurate_rnd:in_color_matrix=bt709:out_range=pc,format=rgb24','-fps_mode','passthrough','-f','rawvideo','-'],capture_output=True).stdout
    F=np.frombuffer(r,np.uint8).reshape(-1,H,W,3); return (F[::-1] if o.get('rev') else F),N
if __name__=='__main__':
    if sys.argv[1]=='s':
        T=[]
        for e in E:
            if len(sys.argv)>2 and e[0] not in sys.argv[2:]: continue
            m=list(e); d=e[5]-e[4]; m[3]=e[3]+d*.5; m[5]=m[4]+.05; m[7]={}; F,_=frames(m); g=grade(F[0],P[e[0]],light(P[e[0]])); g=cv2.resize(g,(480,360),interpolation=cv2.INTER_AREA); cv2.putText(g,e[0],(5,352),0,.6,(255,255,0),1); T.append(g)
        while len(T)%5: T.append(T[0]*0)
        cv2.imwrite('look.jpg',np.vstack([np.hstack(T[k:k+5]) for k in range(0,len(T),5)])[...,::-1],[1,92])
    else:
        for e in E:
            if e[0] in sys.argv[2:]:
                F,N=frames(e); V=light(P[e[0]]); print(e[0],len(F),N,flush=True); O=np.lib.format.open_memmap(f'sh/{e[0]}.npy',mode='w+',dtype=np.uint8,shape=(N,H,W,3))
                for k in range(N): O[k]=grade(F[min(k,len(F)-1)],P[e[0]],V)
