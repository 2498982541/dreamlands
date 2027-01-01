# 全片声音：各章音乐和旁白，旁白时音乐让开。用户要求不放任何环境声和拟音。用法：python3 tools/film/edit/mix.py build/film/sound.wav [check]
import json,subprocess,sys
import numpy as np
from notes import V
R=48000; M='content/masters/'
S=json.load(open('content/film/shots.json'))
at={};t=0
for s in S: at[s['id']]=t; t+=s['seconds']
L=int(t*R); music=np.zeros((L,2),np.float32); voice=np.zeros((L,2),np.float32)
def load(p):
    r=subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','2','-ar',str(R),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(r,np.float32).reshape(-1,2)
def put(dst,a,start,gain=1,fin=0,fout=0):
    i=int(start*R); a=a[:max(0,L-i)].copy()*gain
    if fin: n=min(len(a),int(fin*R)); a[:n]*=np.linspace(0,1,n)[:,None]
    if fout: n=min(len(a),int(fout*R)); a[-n:]*=np.linspace(1,0,n)[:,None]
    dst[i:i+len(a)]+=a
end=lambda i:at[i]+next(s['seconds'] for s in S if s['id']==i)
# (主题, 分轨, 从哪个镜头, 主题第几秒起, 到哪一秒止, 音量, 淡入, 淡出)
cues=[('kadath_void','mix','P1',69,at['P8']+3,1,2,3),*[('enchanted_wood',k,'101',0,end('110')+1.5,1,1,3) for k in ('bed','melody','rhythm')],
('ulthar_skai','mix','201',0,end('211')+1,1,.5,2),('black_ports','mix','301',0,end('310'),1,.5,3),
('thran_oukranos','mix','401',0,end('411')+.5,1,1,2),('celephais','mix','501',0,end('509')+1.5,1,.2,3),
('lost_cities','mix','601',0,end('611'),1,.5,3),
# 船到边沿时音乐推到最响，一翻过去全停
('kadath_void','mix','612',96,at['612']+11.5,1.1,1.5,.06),('kadath_void','bed','701',2,end('701')+2,.8,4,3),
('underworld','mix','702',0,end('714'),1,3,1),('north','mix','801',0,at['801']+120,1,.2,4),
*[('sentinels',k,'901',0,end('904'),1.3,0,3) for k in ('bed','melody')],('kadath_void','bed','901',20,end('904'),.45,3,4),('kadath_void','mix','1001',0,end('1008'),1,.5,3),
# 飞进虚空那一段不要打击乐：用卡达斯的长音垫着，城市出现时节奏才进来
*[('kadath_void',k,'1101',2,at['1103']+4,.8,2,5) for k in ('bed',)],*[('sunset_city',k,'1101',0,end('1113'),1,.2,3) for k in ('bed','melody')],
('sunset_city','rhythm','1103',at['1103']-at['1101'],end('1113'),1,2,3)]
for th,st,i,f,to,g,a,b in cues:
    x=load(f'{M}music/{th}/{st}.opus')
    put(music,x[int(f*R):int((f+to-at[i])*R)],at[i],g,a,b)
duck=np.ones(L,np.float32)
for i,(v,o,_) in V.items():
    x=load(f'{M}narration/{v}.opus'); s=at[i]+o; put(voice,x,s)
    a,b=int((s-.6)*R),int((s+len(x)/R+.8)*R); k=int(.8*R)
    env=np.full(b-a,.42,np.float32); env[:k]=np.linspace(1,.42,k); env[-k:]=np.linspace(.42,1,k)
    a0=max(a,0); m=env[a0-a:a0-a+min(b,L)-a0]; duck[a0:a0+len(m)]=np.minimum(duck[a0:a0+len(m)],m)
db=lambda x:20*np.log10(np.sqrt((x[np.abs(x).sum(1)>1e-3]**2).mean())+1e-9)
print('music',db(music),'voice',db(voice))
v=10**((db(music)+3.5-db(voice))/20)
out=music*duck[:,None]+voice*v
out/=max(1,np.abs(out).max()/.97)
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(R),'-ac','2','-i','-','-c:a','pcm_s16le',sys.argv[1]],input=out.astype(np.float32).tobytes(),check=True)
print('seconds',L/R)
if len(sys.argv)>2:   # 旁白清不清楚：300–4000 赫兹里，人声比其他声音高多少分贝
    band=lambda x:(lambda f:np.fft.irfft(np.where((np.fft.rfftfreq(len(x),1/R)>300)&(np.fft.rfftfreq(len(x),1/R)<4000),f,0)))(np.fft.rfft(x.mean(1)))
    for i,(n,o,d) in V.items():
        a,b=int((at[i]+o)*R),int((at[i]+o+d)*R); a1=voice[a:b]*v; a2=(music*duck[:,None])[a:b]
        p,q=band(a1),band(a2); on=np.abs(p)>np.abs(p).max()*.03
        print(i,n,round(20*np.log10(np.sqrt((p[on]**2).mean())/np.sqrt((q**2).mean())),1))
