import cv2,numpy as np,subprocess
c=cv2.VideoCapture('lights_off_4x3.mp4'); L=[];D=[];p=None
while 1:
    ok,f=c.read()
    if not ok: break
    g=cv2.resize(cv2.cvtColor(f,6),(360,270),interpolation=3).astype(np.float32); L.append(g.mean()); D.append(0 if p is None else np.abs(g-p).mean()); p=g
D=np.array(D);L=np.array(L); print('frames',len(L)); run=0;W=[]
for i,d in enumerate(D):
    if d<.08: run+=1
    else:
        if run>=6: W.append((round((i-run)/24,2),run))
        run=0
print('still stretches >=6 frames:',W); print('black:',[round(i/24,2) for i in range(1,len(L)) if L[i]<2 and L[i-1]>=2])
a=np.frombuffer(subprocess.run('ffmpeg -v error -i lights_off_4x3.mp4 -ac 1 -ar 48000 -f f32le -',shell=True,capture_output=True).stdout,np.float32); e=np.sqrt(np.convolve(a*a,np.ones(240)/240,'same'))
for t in (6.75,8.13,15.0,19.05,20.87,31.8,40.7,42.67): s=a[int((t-.06)*48000):int((t+.1)*48000)]; k=np.argmax(np.abs(s)>.3*np.abs(s).max()); print(t,'sound at',round(k/48-60,1),'ms',end=' | ')
