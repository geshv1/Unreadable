"""python3 sound.py -> mix.wav   no music: light switches, room, heart, and the few real sounds that belong to the picture"""
import numpy as np,subprocess,sys
from scipy.signal import butter,sosfilt
SR=48000; D=45; M=np.zeros((SR*D,2)); 
def ld(i): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f'sfx/{i}.wav','-ac','2','-ar',str(SR),'-f','f64le','-'],capture_output=True).stdout,np.float64).reshape(-1,2).copy()
def flt(x,kind,f): return sosfilt(butter(2,f,kind,fs=SR,output='sos'),x,axis=0)
def put(x,t,db,peak=True,fi=.002,fo=.05):
    x=x.copy(); 
    if peak: x/=np.abs(x).max()+1e-9
    a,b=int(fi*SR),int(fo*SR); a=min(a,len(x)//2); b=min(b,len(x)//2); x[:a]*=np.linspace(0,1,a)[:,None]; x[-b:]*=np.linspace(1,0,b)[:,None]; i=int(t*SR); x=x[:len(M)-i]; M[i:i+len(x)]+=x*10**(db/20)
def on(x):                                                       # start at the first real hit
    e=np.abs(x).max(1); return x[max(0,np.argmax(e>.25*e.max())-int(.004*SR)):]
def cut(x,a,b): return x[int(a*SR):int(b*SR)]
def room(x,wet=.35,t=1.1):                                       # big empty hall around a dry sound
    r=np.random.default_rng(2); n=int(t*SR); ir=r.normal(0,1,(n,2))*np.exp(-np.arange(n)/SR*5.5)[:,None]; ir=flt(flt(ir,'low',3800),'high',160); ir/=np.sqrt((ir**2).sum(0)); L=len(x)+n; X=np.fft.rfft(x,L,axis=0)*np.fft.rfft(ir,L,axis=0); y=np.fft.irfft(X,L,axis=0); o=np.vstack([x,np.zeros((n,2))]); return o+y*wet
t=np.arange(int(1.6*SR))/SR; SUB=(np.sin(2*np.pi*(46*t+26*(1-np.exp(-t*16))/16*1.9))*np.exp(-t*3.4))[:,None]*[1,1]
click=on(ld(2585)); CL=room(click,.45); hum=flt(ld(2132),'low',1800); hum=np.vstack([hum,hum,hum])
def boom(t0,db,src=498): put(on(ld(src)),t0,db); put(SUB,t0,db-3)
# bed: air of a big dark room. It stops completely while the light is off
air=flt(flt(ld(1177),'low',420),'high',45); air=air[5*SR:5*SR+D*SR]; air/=np.sqrt((air**2).mean()); env=np.ones(len(air))
for a,b in ((8.13,8.5),(20.87,21.25),(23.07,24.1),(42.67,43.05)): env[int(a*SR):int(b*SR)]=0
env=np.convolve(env,np.ones(900)/900,'same'); M[:len(air)]+=air*env[:,None]*10**(-40/20)
boom(0,-3.5)                                                     # STOP
tick=on(ld(1059)); 
for i in range(4): put(cut(tick,0,.3),4.0+i*.5,-15-(i%2)*2)      # the alarm clock
put(on(ld(2053)),6.08,-6); put(on(ld(563)),6.80,-6,fo=.4); put(on(ld(2051)),7.55,-5)          # glove, drum, bag
for a in (8.13,20.87,23.07,42.67): put(CL,a-.004,-4.5)           # light off
for a in (8.5,15.0,24.1,43.05): put(CL,a-.004,-8)                # light on
for a,b,db in ((8.52,15.0,-33),(24.12,27.2,-35),(43.07,45,-33)): x=cut(hum,1,1+b-a); x/=np.sqrt((x**2).mean()); put(x*10**(db/20),a,0,False,.3,.25)
hb=on(ld(490)); hb=flt(hb,'low',240)
for i,t0 in enumerate((9.0,10.2,11.4,12.6)): put(hb,t0,-10.5+i*.8)   # one slow heart under the question
boom(13.25,-9)                                                   # geshv1.com lands
boom(19.05,-6); boom(21.25,-8)                                   # the two "f**k it"
put(hb,23.55,-8)
cr=ld(462); c1=flt(cut(cr,2,4.4),'low',500); put(c1,29.4,-13,fi=1.9,fo=.05); put(cut(cr,2.4,4.6),31.8,-8.5,fi=.01,fo=.35); boom(31.8,-1.5,2902)   # the crowd: far away, then there
for t0,i,db in ((33.6,2053,-7),(34.0,2103,-9),(34.8,2164,-4),(35.2,563,-8)): put(on(ld(i)),t0,db,fo=.15)
put(SUB,34.8,-6)
put(flt(cut(cr,5,8.4),'low',420),39.2,-21,fi=1.4,fo=.02)
boom(40.7,-2.5,2901); 
put(hb,43.6,-8); put(hb,44.45,-11,fo=.1)
M[int(42.67*SR)+int(.0*SR):int(42.67*SR)+300]*=1
k=int(42.67*SR); tail=M[k:k+int(.38*SR)].copy(); T=np.zeros_like(M); 
x=M*10**(float(sys.argv[1] if len(sys.argv)>1 else 0)/20); x=np.tanh(x*1.05)/1.05; x[-int(.12*SR):]*=np.linspace(1,0,int(.12*SR))[:,None]
subprocess.run(['ffmpeg','-v','error','-y','-f','f64le','-ar',str(SR),'-ac','2','-i','-','-af','alimiter=limit=0.82:level=false:attack=3:release=60','-c:a','pcm_s24le','mix.wav'],input=x.tobytes()); print(subprocess.run('ffmpeg -hide_banner -i mix.wav -af ebur128=peak=true -f null - 2>&1 | grep -E "^ +(I|LRA|Peak):"',shell=True,capture_output=True,text=True).stdout)
