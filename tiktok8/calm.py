"""the festival lights strobe twice a second: replace the flash frames by a blend of the calm frames around them (no strobing in the film)"""
import numpy as np
A=np.load('sh/dj.npy',mmap_mode='r+'); m=np.array([a[::6,::6].mean() for a in A]); med=np.median(m); ok=[i for i in range(len(A)) if m[i]<med*1.06]; print(m.round().astype(int),len(ok)); G={i:A[i].astype(np.float32) for i in ok}
for i in range(len(A)):
    if i in G: continue
    l=max([k for k in ok if k<i],default=None); r=min([k for k in ok if k>i],default=None); l=r if l is None else l; r=l if r is None else r; u=0 if l==r else (i-l)/(r-l); A[i]=(G[l]*(1-u)+G[r]*u).astype(np.uint8)
A.flush(); print(np.array([a[::6,::6].mean() for a in A]).round().astype(int))
