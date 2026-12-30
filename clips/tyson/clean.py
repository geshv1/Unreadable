"""takes the burned-in captions off: real picture from neighbouring frames where the camera stands still, inpaint where it moves"""
import cv2,numpy as np
from scipy.ndimage import grey_opening
X0,Y0,X1,Y1=110,240,500,660; c=cv2.VideoCapture('in.mov'); G=[]; R=[]
while 1:
    r,f=c.read()
    if not r: break
    G.append(f[Y0:Y1,X0:X1].copy()); R.append(cv2.resize(f[:,560:],(218,270),interpolation=cv2.INTER_AREA))
G=np.stack(G); N=len(G); O=G.copy(); mn=G.min(3)
#        from,to, bright run length, still camera?
SH=[(0,100,1,1),(100,118,3,0),(118,163,4,0),(163,207,8,0),(207,310,1,1),(310,356,6,0),(356,400,1,0),(400,496,1,1)]
E=lambda k:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(k,k)); M=np.zeros(mn.shape,np.uint8)
for a,b,L,st in SH:
    a2=max(a-14,0) if a==163 else a; b2=b+8 if b==207 else b; g=mn[a2:b2]; g=grey_opening(g,size=(L,1,1)) if L>1 else g; g=g[a-a2:a-a2+b-a]
    for i in range(b-a):
        th=cv2.morphologyEx(g[i],cv2.MORPH_TOPHAT,np.ones((45,45),np.uint8)); m=((g[i]>(190 if L>1 else 130))&(th>(60 if not (a in(100,310)) else 22))).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); k,l,s,_=cv2.connectedComponentsWithStats(m); keep=np.zeros(k,np.uint8)
        for j in range(1,k):
            x,y,w,h,ar=s[j]; keep[j]=(12<h<100 and w<386 and ar>(70 if not (a in(118,163)) else 160) and x>(2 if st else 12) and y+h<417)
        M[a+i]=keep[l]
R=np.stack(R).astype(np.float32); LV=np.median(R,(1,2,3))
gain=np.ones(N,np.float32); FLF=[]
for a,b,L,st in SH:
    if st:
        ref=np.median(LV[a:min(b,455)]); gain[a:b]=LV[a:b]/ref
        FLF+=[i for i in range(a,b) if gain[i]>1.25]
print('flash frames',FLF,'fade',[round(float(gain[i]),2) for i in range(455,496,6)])
# where the same words stand over a moving picture, the letters are the only thing that stays white the whole time
for a,b in [(101,106),(107,118),(121,128),(130,140),(148,177),(178,203),(203,215),(313,319),(321,333),(335,353),(353,366),(397,427)]:
    lo=mn[a:b].min(0); th=cv2.morphologyEx(lo,cv2.MORPH_TOPHAT,np.ones((45,45),np.uint8)); m=((lo>150)&(th>25)).astype(np.uint8); m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8)); k,l,t,_=cv2.connectedComponentsWithStats(m); kp=np.zeros(k,np.uint8); kp[1:]=(t[1:,4]>60)&(t[1:,3]>9)
    e=b+(1 if b in(177,203) else 0); M[max(a-1,0):e]|=kp[l]
for i in FLF: M[i]|=M[i-1]|M[i+1]*(i!=50)
u=M[150:160].max(0); u=cv2.dilate(u,E(7))
for i in range(147,177): M[i]|=u
Z=np.zeros(M.shape[1:],np.uint8); Z[185:265]=1; M[178:203]*=Z                      # only where the words are, so the ropes stay whole
Z[:]=0; Z[45:150,85:]=1; M[203:207]*=Z
Z[:]=0; Z[45:125,195:]=1; Z[135:262]=1; Z[330:]=1; M[163:177]*=Z
np.save('mask.npy',M)
for a,b,L,st in SH:
    big=np.stack([cv2.dilate(m,E(17)) for m in M[a:b]]); fl=G[a:b].astype(np.float32)
    for i in range(b-a):
        if not M[a+i].any(): continue
        need=big[i]>0; out=G[a+i].copy()
        if st and a+i not in FLF:
            bx=cv2.GaussianBlur(G[a+i],(0,0),1).astype(np.float32); acc=np.zeros(out.shape,np.float32); ct=np.zeros(out.shape[:2],np.float32)
            for d in range(1,b-a):
                for j in (i-d,i+d):
                    if 0<=j<b-a and a+j not in FLF and gain[a+j]>.6: u=need&(big[j]==0)&(ct<5); acc[u]+=np.minimum(fl[j][u]*(gain[a+i]/max(gain[a+j],.05)),255); ct[u]+=1
                if (ct[need]>=5).all(): break
            ok=ct>0; out[ok&need]=(acc[ok&need]/ct[ok&need][:,None]).astype(np.uint8); rest=(need&~ok).astype(np.uint8)
            # even out light differences at the border
            ring=(cv2.dilate(big[i],E(9))>0)&~need; 
            if rest.any(): out=cv2.inpaint(out,rest,5,cv2.INPAINT_TELEA)
        else:
            out=cv2.inpaint(out,big[i],7,cv2.INPAINT_TELEA); sm=cv2.bilateralFilter(out,13,22,6); w=cv2.GaussianBlur(big[i].astype(np.float32),(0,0),2)[...,None]; out=(out*(1-w)+sm*w).astype(np.uint8)
        w=np.clip(cv2.GaussianBlur(cv2.dilate(big[i],E(5)).astype(np.float32),(0,0),2.5),0,1)[...,None]; O[a+i]=(G[a+i]*(1-w)+out*w+.5).astype(np.uint8)
np.save('clean.npy',O); k=[17,18,19,35,50,51,122,129,138,146,155,164,170,177,185,190,198,205,212,290,301,316,330,340,354,362,398,447,462,474]
T=[np.hstack([G[n],O[n]]) for n in k]; cv2.imwrite('clean.png',np.vstack([np.hstack(T[i:i+5]) for i in range(0,30,5)]))
