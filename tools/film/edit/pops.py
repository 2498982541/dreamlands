# pops.py 视频…：找“突然冒出来”的画面块：这一帧变了，前后帧都没怎么变
import sys,subprocess,numpy as np
W,H,B=640,360,8
for f in sys.argv[1:]:
    raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f'scale={W}:{H}:flags=area','-pix_fmt','gray','-f','rawvideo','-'],capture_output=True).stdout
    a=np.frombuffer(raw,np.uint8).reshape(-1,H,W).astype(np.float32)
    d=np.abs(np.diff(a,axis=0)); d=d[:,:H//B*B].reshape(len(d),H//B,B,W//B,B).mean((2,4))
    s=d[1:-1]-1.6*np.maximum(d[:-2],d[2:]); s[s<3]=0
    n=(s>0).reshape(len(s),-1).sum(1); t=np.argsort(-n)[:6]
    print(f.split('/')[-1],'frames',len(a),'pop blocks',int(n.sum()),'per frame %.2f'%(n.sum()/len(n)),'worst',[(int(i)+1,int(n[i])) for i in t])
