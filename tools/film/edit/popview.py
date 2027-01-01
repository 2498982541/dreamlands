import sys,subprocess,numpy as np
from PIL import Image,ImageDraw
# popview.py 输出.jpg 视频:帧 …：前一帧、后一帧、差别
out,*q=sys.argv[1:]; W,H=640,360
s=Image.new('RGB',(3*W,len(q)*H))
for r,x in enumerate(q):
    f,n=x.split(':'); n=int(n)
    raw=subprocess.run(['ffmpeg','-v','error','-i',f,'-vf',f"select='between(n,{n-1},{n+2})',scale={W}:{H}",'-vsync','0','-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout
    a=np.frombuffer(raw,np.uint8).reshape(-1,H,W,3).astype(np.int16)
    d=[np.abs(a[i+1]-a[i]).max(2) for i in range(3)]
    p=np.clip((d[1]-1.3*np.maximum(d[0],d[2]))*5,0,255).astype(np.uint8)
    for c,im in enumerate((a[1].astype(np.uint8),a[2].astype(np.uint8),np.stack([p]*3,2))): s.paste(Image.fromarray(im),(c*W,r*H))
    ImageDraw.Draw(s).text((5,r*H+5),x,fill=(255,255,0))
s.save(out,quality=88)
