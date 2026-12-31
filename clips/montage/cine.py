"""dark cinema grade for an old-footage montage. Cuts, speed, order and framing stay; no captions, no added sound.
python3 cine.py s <frames..> -> w.jpg (before / after)    python3 cine.py r <shot 0..10> -> p<shot>.mp4    needs in.mov"""
import cv2,numpy as np,subprocess,sys
cv2.setNumThreads(1); IW,IH=1362,1080; W,H=1440,1080; CH=1022; CY=29                       # 1362x1022 is 4:3: only the thin black edge at top and bottom goes
#      from  to  exposure  light x,y  keep-colour  TV-line filter
SHOT=[(0,27,.84,.42,.45,.44,1),(27,62,.80,.50,.50,.34,1),(62,100,.76,.50,.45,.40,1),(100,148,.74,.68,.58,.34,1),(148,197,1.02,.50,.48,.42,0),(197,252,.98,.46,.46,.40,0),
 (252,307,1.35,.52,.50,.34,0),(307,367,1.45,.50,.62,.46,0),(367,403,1.36,.55,.42,.50,0),(403,438,1.08,.46,.50,.44,0),(438,486,1.16,.55,.48,.42,0)]
LW=np.float32([.2126,.7152,.0722]); yy,xx=np.mgrid[:H,:W].astype(np.float32); xx/=W; yy/=H; RGD=[np.random.default_rng(i).uniform(0,1,(H,W,1)).astype(np.float32) for i in range(7)]
def read(a,b):
    r=subprocess.run(['ffmpeg','-v','error','-threads','2','-i','in.mov','-an','-vf',f"select='between(n,{a},{b-1})',crop={IW}:{CH}:0:{CY},scale=out_range=pc:in_range=tv:in_color_matrix=bt709:flags=bicubic+accurate_rnd+full_chroma_int+full_chroma_inp,format=rgb24",'-fps_mode','passthrough','-f','rawvideo','-'],capture_output=True).stdout
    return np.frombuffer(r,np.uint8).reshape(-1,CH,IW,3)
def lines(f):                                                    # old TV recording: line pattern every 4.93 px. Nothing real lives above that vertical frequency
    q=np.fft.rfftfreq(f.shape[0]); f=np.fft.irfft(np.fft.rfft(f,axis=0)*np.clip((.150-q)/.055,0,1)[:,None,None],f.shape[0],axis=0).astype(np.float32)
    y=cv2.blur(f@LW,(45,1)); b=np.fft.irfft(np.fft.rfft(y,axis=0)*np.clip((q-.050)/.03,0,1)[:,None],f.shape[0],axis=0).astype(np.float32)   # what is left: thin, long, weak horizontal lines
    return f-(np.tanh(b/20)*20)[...,None]
DIS=cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_FAST); GX,GY=np.meshgrid(np.arange(IW,dtype=np.float32),np.arange(CH,dtype=np.float32))
def calm(S,i):                                                   # average with the neighbours, only where they really show the same thing: removes shimmer and blocks, no ghosts
    f=S[i]; s=lambda q:cv2.resize(cv2.cvtColor(np.clip(q,0,255).astype(np.uint8),7),(IW//2,CH//2),interpolation=3); g=s(f); A=f.copy(); w=np.ones(f.shape[:2]+(1,),np.float32)
    for k in (i-2,i-1,i+1,i+2):
        if 0<=k<len(S):
            fl=cv2.resize(DIS.calc(g,s(S[k]),None),(IW,CH))*2; q=cv2.remap(S[k],GX+fl[...,0],GY+fl[...,1],1,borderMode=cv2.BORDER_REPLICATE); d=cv2.GaussianBlur(np.abs(q-f).mean(2),(0,0),2.5); m=(np.exp(-(d/6.5)**2)*(.9 if abs(k-i)==1 else .6))[...,None]; A+=q*m; w+=m
    return A/w
def sharp(f,k=1.):                                               # gentle: detail from the picture itself, softly limited, so skin stays skin and no outlines appear
    y=f@LW; G=lambda s:cv2.GaussianBlur(y,(0,0),s); e=G(1.0); lim=lambda d,m:np.tanh(d/m)*m
    n=lim(.62*(e-G(2.8)),9)+lim(.34*(G(2.8)-G(8)),10)+lim(.16*(G(8)-G(36)),10); return f+(n*k)[...,None]
C=np.interp(np.linspace(0,2.5,2501),[0,.035,.09,.20,.36,.56,.80,1.1,1.6,2.5],[.005,.013,.043,.135,.300,.500,.675,.790,.860,.90]).astype(np.float32)
def pool(x,y): r=np.hypot((xx-x)/.62,(yy-y)/.74); return cv2.GaussianBlur(1-.80*np.clip((r-.42)/.80,0,1)**1.4,(0,0),40)[...,None]
def grade(f,ex,V,keep):
    f=np.clip(f,0,255)/255; y=(f@LW)[...,None]; mx,mn=f.max(2),f.min(2); s=(mx-mn)/(mx+1e-3); r,g,b=f[...,0],f[...,1],f[...,2]; h=np.where(mx==r,(g-b)/(mx-mn+1e-3)*60,180.)
    red=np.clip((s-.60)/.15,0,1)*np.clip((13-np.abs(h+4))/8,0,1)*np.clip((mx-.12)/.15,0,1); red=cv2.GaussianBlur(red.astype(np.float32),(0,0),3)[...,None]*.8
    v=y*ex*V; L=C[np.clip(v*1000,0,2500).astype(np.int32)]; q=cv2.resize(np.clip(L-.5,0,1)[...,0],(W//6,H//6),interpolation=3); L=L+cv2.resize(cv2.GaussianBlur(q,(0,0),8),(W,H))[...,None]*.22
    t=np.clip(L*1.6,0,1); o=L*(np.float32([.95,.99,1.055])*(1-t)+np.float32([1.035,1.0,.94])*t); c=f-y; warm=np.clip(c[...,:1]*6,0,1); purple=cv2.GaussianBlur((np.clip((-18-h)/14,0,1)*(mx==r)+((mx==b)&(r>g))).astype(np.float32),(0,0),3)[...,None]; o=o+c*ex*V*keep*(.25+1.05*warm)*(1-.75*np.clip(purple,0,1))
    R=np.concatenate([L*1.55+.015,L*.22,L*.25],2); return o*(1-red)+R*red
def shot(i,only=None):
    a,b,ex,x,y,keep,ln=SHOT[i]; a0,b0=(a,b) if only is None else (max(a,only-2),min(b,only+3)); S=[q.astype(np.float32) for q in read(a0,b0)]
    if ln: S=[lines(q) for q in S]
    V=pool(x,y)
    for n in (range(a,b) if only is None else [only]):
        f=sharp(calm(S,n-a0)); f=cv2.resize(f,(W,H),interpolation=cv2.INTER_CUBIC); yield n,np.clip(grade(f,ex,V,keep)*255+RGD[n%7],0,255).astype(np.uint8)
if __name__=='__main__':
    if sys.argv[1]=='s':
        T=[]
        for n in map(int,sys.argv[2:]):
            i=next(k for k,q in enumerate(SHOT) if q[0]<=n<q[1]); o=next(shot(i,n))[1]; cv2.imwrite(f'f{n}.png',o[...,::-1]); z=lambda q:cv2.resize(q,(480,360),interpolation=3); t=np.vstack([z(read(n,n+1)[0]),z(o)]); cv2.putText(t,f'{n} m{o.mean():.0f}',(6,350),0,.6,(255,255,0),2); T.append(t)
        cv2.imwrite('w_'+sys.argv[2]+'.jpg',np.hstack(T)[...,::-1],[1,91])
    else:
        i=int(sys.argv[2]); w=subprocess.Popen(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1440x1080','-r','30','-i','-','-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=bicubic+accurate_rnd+full_chroma_int+full_chroma_inp,format=yuv420p,setsar=1','-c:v','libx264','-threads','1','-profile:v','high','-preset','medium','-crf','14','-x264-params','aq-mode=3:deblock=-1,-1','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv',f'p{i:02d}.mp4'],stdin=subprocess.PIPE)
        for n,o in shot(i): w.stdin.write(o.tobytes())
        w.stdin.close(); print(i,'rc',w.wait(),flush=True)
