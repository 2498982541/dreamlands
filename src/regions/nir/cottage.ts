import type { Vec3 } from '../../core/frames.ts'
import { random } from '../../core/random.ts'
import { pose } from '../hatheg-kla/paint.ts'
import { Croft } from './croft.ts'

export const oak=0x624133,beam=0x463337,straw=0xc89857
const flint=[0x90847a,0xad9380,0x857973,0xa6978c]
const lime=[0xffe1b7,0xdfa87b,0xccb792,0xf2c294]
const dye=[0x386969,0x803827,0x466072,0x633532]
const reed=[0xb89a66,0xa5855a,0x9a8156,0xc6ab76]
const lengths=[8.75,7.4,8.3,9.05]
const heights=[5.5,6.1,5.15,5.96]
const depths=[6.1,6.4,6.85,7.2]
export function dimensions(k:number) {
  const end=k===1||k===3
  const w=lengths[k],d=depths[k],h=heights[k]
  const chimney:Vec3=[(k%2?1:-1)*(w*.5-1.38),h+1.44,-.68]
  return {w,d,h,end,chimney}
}

export function thatch(g:Croft,w:number,d:number,eave:number,h:number,tint:number,detail?:Croft) {
  const rng=random('thresh'+w+h)
  const span=w/2,rise=h-eave
  function at(x:number,t:number,s:number,offset=0):Vec3 {
    const a=x*2-1,sag=.13*Math.cos(2.7*a)+.043*Math.cos(7*a+.6)
    const roll=.022*Math.sin(13*a)+.030*Math.cos(9*a+2*t)
    return [a*(span-.24*t*t),eave+rise*t-sag+roll*(1-t)+.26*Math.sin(3.14159*t)*(1-.4*t)+offset,
      s*(d*.5*(1-t)+.27*Math.sin(3.14*t)+.094*Math.cos(7*a)*(1-t))]
  }
  for(const s of [-1,1]) {
    const n=detail?28:16,steps=detail?8:6
    const pt=(i:number,j:number,a=0)=>at(s>0?i/n:1-i/n,j/steps,s,a)
    for(let i=0;i<n;i++) {
      for(let j=0;j<steps;j++)
        g.quad(pt(i,j+1),pt(i,j),pt(i+1,j),pt(i+1,j+1),tint,(.93+.10*rng())*(j===0?.86:1))
      g.quad(pt(i,0,-.34),pt(i+1,0,-.34),pt(i+1,0),pt(i,0),0x8a5e3b,.9+.14*rng())
      g.quad(pt(i,0,-.34),pt(i,steps,-.34),pt(i+1,steps,-.34),pt(i+1,0,-.34),beam)
    }
    for(const i of [0,n]) for(let j=0;j<steps;j++) {
      const edge=[pt(i,j),pt(i,j+1),pt(i,j+1,-.34),pt(i,j,-.34)]
      if(!i) edge.reverse()
      g.quad(edge[0],edge[1],edge[2],edge[3],0x996538)
    }
    if(!detail) continue
    for(let i=0;i<34;i++) {
      const a=i/34,b=(i+1)/34
      const t=i%2?.799:.839
      const pts=[at(a,t,s,.085),at(b,.826,s,.085),at(b,1,s,.083),at(a,1,s,.083)]
      if(s<0) pts.reverse()
      detail.quad(pts[0],pts[1],pts[2],pts[3],0xd9a861,.9+.14*rng())
    }
    for(let i=0;i<9;i++) detail.rod(at(i/9,.88,s,.122),at((i+1)/9,.88,s,.122),.054,.058,oak,5)
  }
}

function face(w:number,main:boolean,end:boolean,k:number,h:number,g:Croft,trim:Croft,glass:Croft) {
  const rng=random('cottage'+w+main+k)
  const plaster=lime[k],half=w/2
  const gaps=main ? (end?[-1.51,1.28]:[-w*.31,-.17,w*.31]):[-.21*w,.21*w]
  const door=main?(end?k===1?1:0:1):-1
  const wall=(a:number,b:number,y:number,t:number)=>g.quad([a,y,0],[b,y,0],[b,t,0],[a,t,0],plaster)
  let left=-half
  for(const [i,x] of gaps.entries()){
    const entry=i===door
    const y=entry?0:1.08,top=entry?2.28:2.15,b=entry?.65:.63
    wall(left,x-b,-.42,2.94)
    wall(x-b,x+b,top,2.94)
    if(entry) {
      g.box(x,0,-.205,b*2,top,.08,dye[k])
      for(let j=0;j<7;j++) trim.box(x+(j-3)*.166,.05,-.162,.159,2.16,.025,dye[k])
      for(const a of [.28,1.8]) trim.box(x-.31,a,-.118,.58,.09,.071,beam)
      trim.oval(x+.31,1.12,-.066,.077,.078,.085,0xcc9151)
      g.box(x,-.04,.16,1.66,.205,.77,flint[1])
    } else {
      wall(x-b,x+b,-.42,y)
      glass.quad([x-b,y,-.18],[x+b,y,-.18],[x+b,top,-.18],[x-b,top,-.18],0x35404a)
      g.box(x-.014,y-.1,.044,b*2+.36,.14,.42,oak)
      g.box(x,y,-.092,.077,top-y,.112,oak)
      trim.box(x,1.566,-.095,b*2,.063,.085,oak)
      if(main&&k!==3) for(const s of [-1,1]){
        const a=x+s*.986
        g.box(a,y,.054,.47,top-y,.098,dye[k])
        for(const dy of [.13,.84]) trim.box(a,y+dy,.122,.49,.074,.063,oak)
        trim.rod([a-.2,y+.18,.125],[a+.2,y+.89,.125],.045,.048,oak,4)
      }
      for(const s of [-1,1]) for(let j=-1;j<=1;j++){
        const z=-.135,t=1.62+j*.31
        trim.rod([x+s*.054,t-.18,z],[x+s*.57,t+.18,z],.022,.023,0xaf9779,4)
        trim.rod([x+s*.054,t+.18,z],[x+s*.57,t-.18,z],.022,.023,0xaf9779,4)
      }
    }
    for(const s of [-1,1]){
      const u=x+s*b
      g.quad([u,y,0],[u,y,-.21],[u,top,-.21],[u,top,0],beam)
      g.box(x+s*(b+.016),y-.046,-.008,.134,top-y+.13,.247,oak)
    }
    g.box(x,top-.029,-.036,1.58,.165,.36,beam)
    left=x+b
  }
  wall(left,half,-.42,2.94)
  for(const s of [-1,1]) g.box(s*(half-.14),-.22,.015,.213,3.12,.24,beam)
  g.box(0,2.45,.016,w,.171,.205,oak)
  if(end){
    g.tri([-half,2.94,0],[half,2.94,0],[0,h-.26,0],plaster,.83)
    for(const s of [-1,1]) {
      g.rod([s*half,2.57,.06],[0,h-.23,.06],.14,.14,oak,5)
      g.rod([s*half*.73,2.53,.06],[s*.58,3.56,.06],.068,.085,beam,5)
    }
    g.box(0,3.01,.014,1.02,1.03,.133,beam)
    g.box(0,3.14,.091,.77,.77,.045,dye[(k+2)%4])
    trim.box(0,3.06,.12,.08,.9,.057,oak)
    trim.box(0,3.48,.139,.82,.075,.058,oak)
  }
  for(let j=0;j<2;j++) {
    let a=-half
    while(a<half-.08){
      const b=Math.min(half,a+.39+rng()*.48)
      if(door<0||Math.abs((a+b)/2-gaps[door])>.89)
        trim.box((a+b)/2,-.13+j*.293,.052,b-a-.014,.283,.15+rng()*.093,flint[Math.floor(rng()*4)])
      a=b
    }
  }
}

export function cottage(k:number) {
  const {w,d,h,end,chimney:[x,y,z]}=dimensions(k)
  const g=new Croft(),trim=new Croft(),glass=new Croft(),shell=new Croft(),far=new Croft()
  for(let i=0;i<4;i++){
    const wall=new Croft(),sills=new Croft(),panes=new Croft()
    const side=i%2===1,angle=i*Math.PI/2
    const t=pose(Math.sin(angle)*w*.5,0,Math.cos(angle)*d*.5,angle)
    face(side?d:w,i===(end?1:0),side,k,h,wall,sills,panes)
    g.add(wall,t)
    trim.add(sills,t)
    glass.add(panes,t)
  }
  if(k===1) {
    const roof=new Croft()
    thatch(roof,3.85,2.47,2.93,3.94,0x937a50)
    const frame=pose(w*.5+.98,0,-1.28,Math.PI/2)
    for(const s of [-1,1]) {
      for(const body of [g,shell]) body.box(w*.5+1.84,-.13,-1.28+s*1.42,.175,2.94,.175,oak)
      g.rod([w*.5+1.84,2.04,-1.28+s*1.42],[w*.5+1.84,2.78,-1.28+s*.77],.085,.074,beam)
    }
    g.box(w*.5+1.84,2.62,-1.28,.191,.189,3.34,beam)
    g.add(roof,frame)
    far.add(roof,frame)
  }
  for(const body of [g,far]){
    const near=body===g
    thatch(body,w+1.46,d+1.59,2.69,h,reed[k],near?trim:undefined)
    body.box(x,h-2,z,.75,y-h+1.74,.7,0x907361)
    body.box(x,y-.42,z,.91,.155,.83,0x73544a)
    body.rod([x,y-.32,z],[x,y,z],.307,.261,0xa54f32,8)
  }
  trim.rod([x,y,z],[x,y+.021,z],.2,.19,0x392933,8)
  for(let i=0;i<6;i++) trim.box(x,y-.67-i*.3,z,.77,.047,.725,0xac8d6e)
  shell.box(0,-.4,0,w+.08,3.06,d+.1,oak)
  for(const body of [shell,far]) {
    if(body===far) body.box(0,-.8,0,w,3.5,d,lime[k])
    for(const s of [-1,1]) {
      const a:Vec3=[-w/2,2.66,s*d/2],b:Vec3=[w/2,2.66,s*d/2]
      const c:Vec3=[w/2,h-.15,0],e:Vec3=[-w/2,h-.15,0]
      if(body===shell) body.quad(a,b,c,e,oak)
      body.tri([s*w/2,2.66,s*d/2],[s*w/2,2.66,-s*d/2],[s*w/2,h-.15,0],lime[k])
    }
  }
  return {g,trim,glass,shell,far}
}
