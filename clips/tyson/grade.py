"""python3 grade.py a b : puts his clean, graded frames a..b into graded.npy (no captions, no grain) so the captions can be tried out fast"""
import sys,os,subprocess,numpy as np,make
make.ART=[]; make.GR=[np.zeros((1,1,1),np.float32)]*6; make.cv2.setNumThreads(1); a,b=map(int,sys.argv[1:3]); G=np.load('clean.npy',mmap_mode='r'); O=np.lib.format.open_memmap('graded.npy',mode='r+')
rd=subprocess.Popen(['ffmpeg','-v','error','-threads','2','-i','in.mov','-an','-vf','scale=in_color_matrix=bt709:in_range=tv:out_range=pc:flags=bicubic+accurate_rnd+full_chroma_int+full_chroma_inp,format=rgb24','-f','rawvideo','-'],stdout=subprocess.PIPE)
for n in range(b):
    x=rd.stdout.read(1432*1080*3)
    if n<a: continue
    f=np.frombuffer(x,np.uint8).reshape(1080,1432,3).copy(); f[240:660,110:500]=G[n][...,::-1]; O[n]=make.frame(f,n,1.)
rd.kill()
