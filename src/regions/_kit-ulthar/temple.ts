import type { Vec3 } from '../../core/frames.ts'
import { ink, type Shell } from './shell.ts'

export const tower={outer:7.6,inner:6.7,floor:15,door:-.64,well:4.6}
const {outer,inner,floor,door,well}=tower
const tau=Math.PI*2, turns=.88*tau, first=door+.5
// Height of the stair at a bearing measured on from its foot.
export const climb=(a:number)=>floor*Math.min(1,Math.max(0,a/turns))
const at=(a:number,r:number,y:number):Vec3=>[r*Math.sin(a),y,r*Math.cos(a)]

export function temple(s:Shell,solid:(p:Vec3[])=>void) {
  const n=36, w=tau/n, half=1.05/outer
  // Two shells of wall with a doorway through both.
  const edges=Array.from({length:n+1},(_,i)=>door+half+(tau-2*half)*i/n)
  for(let i=0;i<n;i++) {
    const a=edges[i],b=edges[i+1]
    for(let j=0;j<5;j++) {
      const y0=j?j*floor/5:-3,y1=(j+1)*floor/5, r=(y:number)=>outer+.28*(1-Math.max(0,y)/floor)
      s.quad(at(a,r(y0),y0),at(b,r(y0),y0),at(b,r(y1),y1),at(a,r(y1),y1),ink.stone,'ashlar')
      s.quad(at(b,inner,y0),at(a,inner,y0),at(a,inner,y1),at(b,inner,y1),0xb8ab94,'ashlar')
    }
    solid([at(a,outer+.15,-2),at(b,outer+.15,-2),at(b,outer+.15,floor+1),at(a,outer+.15,floor+1)])
    solid([at(a,inner,-2),at(b,inner,-2),at(b,inner,floor+1),at(a,inner,floor+1)])
  }
  const l=door-half,r=door+half,h=2.75
  for(const [a,k] of [[l,1],[r,-1]]) {
    const p=[at(a,outer+.25,0),at(a,inner,0),at(a,inner,h+1),at(a,outer+.25,h+1)]
    s.poly(k>0?p:[p[1],p[0],p[3],p[2]],ink.pale,'ashlar')
    solid(p)
  }
  for(let i=0;i<8;i++) {
    const p=(t:number)=>{ const c=Math.PI*t/8; return [door-half*Math.cos(c),h+.9*Math.sin(c)] as const }
    const [a,ya]=p(i),[b,yb]=p(i+1), out=outer+.27
    s.quad(at(a,out,ya),at(b,out,yb),at(b,out,h+4),at(a,out,h+4),ink.stone,'ashlar')
    s.quad(at(b,inner,yb),at(a,inner,ya),at(a,inner,floor),at(b,inner,floor),0xb8ab94,'ashlar')
    s.quad(at(a,out,h+4),at(b,out,h+4),at(b,outer,floor),at(a,outer,floor),ink.stone,'ashlar')
    s.quad(at(b,out,yb),at(a,out,ya),at(a,inner,ya),at(b,inner,yb),ink.pale,'ashlar')
    const q=(t:number,g:number)=>{ const c=Math.PI*t/8; return at(door-(half+g/outer)*Math.cos(c),out+.12,h+(.9+g)*Math.sin(c)) }
    s.quad(q(i,0),q(i+.93,0),q(i+.93,.5),q(i,.5),ink.pale,'ashlar',i/8)
    s.quad(q(i+.93,.5),q(i,.5),at(a-.0,out-.1,h+4),at(b,out-.1,h+4),ink.pale,'ashlar',i/8)
  }
  solid([at(l,outer+.15,h+.6),at(r,outer+.15,h+.6),at(r,outer+.15,floor+1),at(l,outer+.15,floor+1)])
  solid([at(l,inner,h+.6),at(r,inner,h+.6),at(r,inner,floor+1),at(l,inner,floor+1)])
  // The leaves stand open inwards.
  for(const a of [l,r]) {
    const [x,,z]=at(a,inner,0), [u,,v]=at(a,inner-1,0), p:Vec3[]=[[x,.02,z],[u,.02,v],[u,h+.4,v],[x,h+.4,z]]
    s.poly(p,0x5e3f2a,'timber')
    s.poly([p[1],p[0],p[3],p[2]],0x5e3f2a,'timber')
  }
  s.turn(0,0,[[.04,inner],[.05,.001]],0xa39880,'ashlar',24)

  // One turn of stairs along the wall.
  const count=Math.round(floor/.2)
  for(let i=0;i<count;i++) {
    const a=first+turns*i/count,b=first+turns*(i+1)/count,y=(i+1)*floor/count,d=floor/count
    s.quad(at(a,well,y),at(a,inner,y),at(b,inner,y),at(b,well,y),0xb3a78f,'plaster')
    s.quad(at(a,inner,y-d),at(a,well,y-d),at(a,well,y),at(a,inner,y),0x857c6e,'plaster')
    const base=i<12?0:y-.75
    s.quad(at(b,well,base),at(a,well,base-(i<12?0:d)),at(a,well,y),at(b,well,y),0x978d7c,'ashlar')
    if(i>=12) s.quad(at(b,well,base),at(b,inner,base),at(a,inner,base-d),at(a,well,base-d),0x6e6658,'ashlar')
    if(i%4===0 && y<floor-.6) s.rod(at(a,well+.1,y),at(a,well+.1,y+1),.035,ink.iron,'timber',.035,4)
    const rail=(q:number)=>at(first+turns*q/count,well+.1,(q+1)*floor/count+1)
    if(i%4===0 && i+4<count-2) s.rod(rail(i),rail(i+4),.05,0x6a4a32,'timber',.05,5)
  }
  for(let i=0;i<48;i++) {
    const a=turns*i/48,b=turns*(i+1)/48
    solid([at(first+a,well,climb(a)),at(first+a,inner,climb(a)),at(first+b,inner,climb(b)),at(first+b,well,climb(b))])
    if(i>1&&i<46) solid([at(first+a,well,climb(a)-.7),at(first+b,well,climb(b)-.7),at(first+b,well,climb(b)+1),at(first+a,well,climb(a)+1)])
  }

  // The shrine floor leaves the last flight open.
  const open=tau*.17, end=first+turns
  const deck=(a:number,b:number,r0:number,r1:number)=>{
    // The ring runs in under the disc and the parapet, whose corners do not meet its own.
    const [i,o,y]=r1===inner?[r0-.1,outer-.62,floor-.012]:[r0,r1,floor]
    s.quad(at(a,i,y),at(a,o,y),at(b,o,y),at(b,i,y),0xb5a88e,'ashlar')
    s.quad(at(b,r0,floor-.4),at(b,r1,floor-.4),at(a,r1,floor-.4),at(a,r0,floor-.4),0x7a6a52,'timber')
    solid([at(a,r0,floor),at(a,r1,floor),at(b,r1,floor),at(b,r0,floor)])
  }
  for(let i=0;i<24;i++) {
    const a=end+(tau-open)*i/24,b=end+(tau-open)*(i+1)/24
    deck(a,b,well,inner)
  }
  for(let i=0;i<24;i++) deck(tau*i/24,tau*(i+1)/24,.001,well)
  for(let i=0;i<8;i++) {
    const a=end-open*i/8,b=end-open*(i+1)/8
    s.quad(at(b,well,floor-.4),at(a,well,floor-.4),at(a,well,floor),at(b,well,floor),0x7a6a52,'timber')
    if(i) {
      solid([at(a,well,floor),at(b,well,floor),at(b,well,floor+1),at(a,well,floor+1)])
      s.rod(at(a,well,floor),at(a,well,floor+1),.05,0x6a4a32,'timber',.05,5)
      s.rod(at(a,well,floor+1),at(b,well,floor+1),.06,0x6a4a32,'timber',.06,5)
    }
  }
  const back=end-open
  solid([at(back,well,floor),at(back,inner,floor),at(back,inner,floor+1),at(back,well,floor+1)])
  s.rod(at(back,well,floor+1),at(back,inner,floor+1),.06,0x6a4a32,'timber',.06,5)

  // Eight round arches carry the roof, so that the bells are heard across the river.
  const sill=floor+.95, bays=8, bay=tau/bays, R=outer-.02, rin=outer-.75, spring=floor+3.05, crown=floor+4.35, eaves=floor+4.9
  for(const [r0,y0,y1] of [[outer+.16,floor-.25,floor+.05],[outer+.12,sill-.1,sill+.08]] as const) {
    s.turn(0,0,[[y0,outer],[y0,r0],[y1,r0],[y1,rin]],ink.pale,'ashlar',n)
  }
  s.turn(0,0,[[floor,R],[sill,R]],ink.stone,'ashlar',n)
  for(let i=0;i<n;i++) {
    const a=tau*i/n,b=a+w
    s.quad(at(b,rin,floor),at(a,rin,floor),at(a,rin,sill),at(b,rin,sill),0xb8ab94,'ashlar')
    solid([at(a,rin,floor),at(b,rin,floor),at(b,rin,eaves),at(a,rin,eaves)].map(([x,y,z])=>[x,Math.min(y,sill),z]))
  }
  for(let i=0;i<bays;i++) {
    const c=door+bay*(i+.5)
    const x=(outer+rin)/2*Math.sin(c),z=(outer+rin)/2*Math.cos(c)
    s.turn(x,z,[[sill,.52],[sill+.16,.52],[sill+.24,.36],[spring-.3,.33],[spring-.2,.5],[spring,.54]],ink.pale,'ashlar',9)
    solid([at(c-.05,outer-.1,floor),at(c+.05,outer-.1,floor),at(c+.05,outer-.1,eaves),at(c-.05,outer-.1,eaves)])
    const mid=c+bay/2, r=bay/2-.045
    for(let j=0;j<10;j++) {
      const p=(t:number)=>{ const q=Math.PI*t/10; return [mid-r*Math.cos(q),spring+(crown-spring)*Math.sin(q)] as const }
      const [a,ya]=p(j),[b,yb]=p(j+1), q0=mid-bay/2+bay*j/10,q1=q0+bay/10
      s.quad(at(a,R+.04,ya),at(b,R+.04,yb),at(q1,R+.04,eaves),at(q0,R+.04,eaves),ink.stone,'ashlar')
      s.quad(at(b,rin,yb),at(a,rin,ya),at(q0,rin,eaves),at(q1,rin,eaves),0xb8ab94,'ashlar')
      if(j===0||j===9) {
        // The foot of the wall between two arches.
        const o=j?q1:q0, p=j?b:a
        const foot=(r:number)=>[at(o,r,spring),at(p,r,spring),at(o,r,eaves)], outside=foot(R+.04), inside=foot(rin)
        s.poly(j?outside.reverse():outside,ink.stone,'ashlar')
        s.poly(j?inside:inside.reverse(),0xb8ab94,'ashlar')
      }
      s.quad(at(b,R+.04,yb),at(a,R+.04,ya),at(a,rin,ya),at(b,rin,yb),ink.pale,'ashlar')
    }
  }
  const top=floor+8.7
  s.turn(0,0,[[eaves-.22,outer-.4],[eaves-.28,outer+.72],[eaves-.1,outer+.76],[eaves+.75,outer*.72+.4],[top-1.1,outer*.27],[top,.18]],ink.tile,'tile',n)
  s.turn(0,0,[[eaves-.1,rin],[top-.6,.01]].reverse() as [number,number][],0x5d4632,'timber',18)
  s.turn(0,0,[[top-.15,.3],[top+.25,.16],[top+.4,.42],[top+.75,.42],[top+1.05,.06]],ink.pale,'ashlar',10)

  // Three bells on an oak beam, above the reach of any head.
  s.box(0,floor+4.35,0,2*rin,.28,.34,ink.oak)
  for(const x of [-2.6,0,2.6]) {
    const g=x?.8:1, y=floor+4.35-1.35*g
    s.turn(x,0,[[y,.62*g],[y+.1*g,.6*g],[y+.35*g,.44*g],[y+.95*g,.34*g],[y+1.15*g,.2*g],[y+1.2*g,.01]],0x7a7048,'plaster',12)
    s.turn(x,0,[[y+.3*g,.4*g],[y,.6*g]],0x35301f,'plaster',12)
    s.rod([x,y-.12,0],[x,y+.5*g,0],.07,ink.iron,'plaster',.03,5)
    s.rod([x,y+1.15*g,0],[x,floor+4.4,0],.07,ink.iron,'timber',.07,4)
  }
  // The dais of the patriarch and the garlands over it. The books lie below, on a round table.
  s.turn(0,0,[[floor,2.1],[floor+.2,2.1],[floor+.2,1.5],[floor+.42,1.5],[floor+.42,.001]],0xe9dcc2,'plaster',16)
  s.box(0,floor+.42,-.35,.95,.45,.7,0xefe3cb,'plaster')
  s.box(0,floor+.42,-.72,1.05,1.5,.14,0xe6d8bd,'plaster')
  for(let i=0;i<96;i++) {
    const a=tau*i/96, sag=(t:number)=>eaves-.35-.7*Math.sin(Math.PI*((t*2)%1))
    s.blob((rin-.25)*Math.sin(a),sag(i/24),(rin-.25)*Math.cos(a),.3,.14,.3,i%4?[0x4f7a35,0x5f8a3f][i%2]:0xc86a7c,'leaf',5,3)
  }
  s.turn(0,0,[[0,.35],[.1,.3],[.75,.2],[.8,1.25],[.9,1.25],[.9,.001]],0x6a4a32,'timber',14)
  s.turn(0,0,[[2.55,.02],[2.6,.36],[2.95,.36],[3.1,.05]],0xffc65a,'lamp',8)
  s.rod([0,3.1,0],[0,floor-.4,0],.02,ink.iron,'timber',.02,4)
  for(const [x,z,t] of [[-.5,.2,0x5d2f28],[.1,-.5,0x34473d],[.45,.35,0x4c3d5a]]) s.box(x,.9,z,.42,.09,.3,t,'plaster')
}

// Ivy climbs in ropes that branch and flatten against the stones.
export function ivy(s:Shell) {
  const rng=s.rng
  function leaf(a:number,y:number) {
    const r=outer+.05+.28*(1-Math.min(1,Math.max(0,y)/floor))+.15*rng(), g=.12+.09*rng(), t=(rng()-.5)*2.2+Math.PI
    const c=at(a,r,y), out=[Math.sin(a),0,Math.cos(a)], side=[Math.cos(a),0,-Math.sin(a)]
    const p=(q:number,l:number):Vec3=>{
      const h=Math.sin(q)*l*g,v=Math.cos(q)*l*g, lift=.12*l*g*(1+Math.cos(q-t))
      return [c[0]+side[0]*h+out[0]*lift,c[1]+v,c[2]+side[2]*h+out[2]*lift]
    }
    const tint=[0x2f5727,0x3d6b2c,0x4d7c34,0x6c8f40][Math.floor(rng()*4)]
    s.poly([p(t,1.5),p(t+1.15,.95),p(t+2.6,.8),p(t-2.6,.8),p(t-1.15,.95)].reverse(),tint,'leaf',rng(),.8+.4*rng())
  }
  const ropes=[2.1,2.6,3.2,4.0,4.5,5.1,.35,.8,-1.5,.05,3.6]
  for(const [i,a0] of ropes.entries()) {
    let a=a0
    const top=[19.4,13,17,19,11,15.5,9,18,12.5,13,9.5][i]
    for(let y=-.2;y<top;y+=.16) {
      a+=(rng()-.47)*.05+.012*Math.sin(y*1.1+i)
      const width=(.75+.5*Math.sin(y*.7+i*2))*(1-.6*y/top)/outer
      for(let k=0;k<(y<floor?11:6);k++) {
        const b=a+(rng()-.5)*2*width, d=((b-door)%tau+tau*1.5)%tau-tau/2
        if(Math.abs(d)<.24 && y<4.6) continue
        // Above the sill only the pillars give a hold.
        if(y>floor+.9 && Math.abs((((b-door)/(tau/8)+.5)%1+1)%1-.0)>.14 && Math.abs((((b-door)/(tau/8)+.5)%1+1)%1-1)>.14 && y<floor+4.2) continue
        leaf(b,y)
      }
    }
  }
}
