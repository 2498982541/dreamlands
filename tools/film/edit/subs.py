# 字幕 film.{zh,en,zh-en}.srt、烧录用的 film.ass 和拼接用的 times.txt：python3 tools/film/edit/subs.py build/film
import json,sys
from notes import V
S=json.load(open('content/film/shots.json')); at={};t=0
for s in S: at[s['id']]=t; t+=s['seconds']
open(sys.argv[1]+'/times.txt','w').write(''.join('%s-00000 %f %d\n'%(s['id'],at[s['id']],s['seconds']*24) for s in S))
M=json.load(open('build/assets/audio/manifest.json'))
P={p['id']:p for p in M['passages']}
rows=[]
for i,(v,o,_) in V.items():
    p=P[v]; a=at[i]+o; c=p['cues']+[p['seconds']+.4]
    for k,l in enumerate(p['lines']): rows.append((a+c[k]-.1,a+c[k+1]-.15,l['zh'],l['en']))
rows.sort()
def tc(x,sep=','): return f'{int(x)//3600:02d}:{int(x)//60%60:02d}:{int(x)%60:02d}{sep}{int(x%1*1000):03d}'
out=sys.argv[1]
for name,f in (('zh',lambda z,e:z),('en',lambda z,e:e),('zh-en',lambda z,e:z+'\n'+e)):
    open(f'{out}/film.{name}.srt','w').write('\n'.join(f'{n+1}\n{tc(a)} --> {tc(b)}\n{f(z,e)}\n' for n,(a,b,z,e) in enumerate(rows)))
ac=lambda x:f'{int(x)//3600}:{int(x)//60%60:02d}:{x%60:05.2f}'
head='''[Script Info]
ScriptType: v4.00+
PlayResX: 3840
PlayResY: 2160
WrapStyle: 2
YCbCr Matrix: TV.709
[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: Z,Noto Serif CJK SC,84,&H00F2F8FA,&H0,&H30000000,&H80000000,1,0,0,0,100,100,3,0,1,4.5,3,2,300,300,110,1
[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
'''
# 行末不留逗号句号；太长就在最靠中间的标点处折成两行
def fold(z):
    z=z.rstrip('，。、；')
    if len(z)<=27: return z
    cut=[i+1 for i,c in enumerate(z) if c in '，；：。' and 7<i<len(z)-7] or [i+1 for i,c in enumerate(z) if c=='、']
    k=z.index('如狼') if '如狼' in z else min(cut,key=lambda i:abs(i-len(z)/2)) if cut else len(z)//2
    return z[:k].rstrip('，。；')+'\\N'+z[k:]
open(out+'/film.ass','w').write(head+'\n'.join('Dialogue: 0,%s,%s,Z,,0,0,0,,{\\fad(250,250)}%s'%(ac(a),ac(b),fold(z)) for a,b,z,e in rows)+'\n')
print(len(rows),max(len(r[2]) for r in rows),max(len(r[3]) for r in rows))
