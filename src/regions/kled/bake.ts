import { Color, Float32BufferAttribute, type Matrix4 } from 'three'
import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { custom, horizon, repeat, tau } from '../_kit-coast/form.ts'
import { Body, Stone, pi, pose, sides, type P } from '../_kit-oukranos/stone.ts'
import { gardenLands } from '../_kit-oukranos/garden.ts'
import { distance } from '../_kit-oukranos/plan.ts'
import { palace } from './palace.ts'
import { trail } from './site.ts'
export { inputs } from '../_kit-oukranos/stone.ts'

const green=[0x2c6550,0x517941,0x235443,0x588d48,0x7d9937,0x244f37]
const ink=(m:Stone)=>green[Math.floor(m.rand()*green.length)]

// The garden renderer sheds the last sprays first. Keep a complete
// crown on the trunk when the split fronds and prop roots disappear.
class Crown extends Stone {
  private cuts:number[]=[]

  next() { this.cuts.push(this.vertices) }

  override geometry() {
    const g=super.geometry(),tags=new Float32BufferAttribute(this.vertices*2,2)
    for(const [layer,start] of this.cuts.entries())
      for(let i=start;i<(this.cuts[layer+1]??this.vertices);i++) tags.setX(i,layer+1)
    return g.setAttribute('uv',tags)
  }
}

const shade=(from:number,to:number,t:number)=>new Color(from).lerp(new Color(to),t).getHex()

// A cupped blade with a wavy edge and a pointed tip. The rows of its mesh sweep
// forward from a pale midrib, so that alternate tones read as side veins.
function leaf(m:Stone,l:number,w:number,rise:number,fall:number,n:number) {
  const c=ink(m),a=m.rand()*.57-.21,phase=m.rand()*tau,rows=n>5?n+2:n,cols=n>5?4:2
  const rib=shade(c,0xc4cf72,.5),dark=shade(c,0x10291c,.3)
  const blade=(t:number,k:number):P=>{
    const s=t+.11*Math.abs(k)*Math.sin(pi*t)
    const b=w*(s>=1?0:Math.pow(Math.sin(pi*Math.pow(s,.75)),.8)*(1-.25*s*s))
    return [a*l*s*s+k*b,s*(rise-fall*s)-k*k*b*.4+.11*b*Math.abs(k)*Math.sin(13*s+phase),l*s]
  }
  m.patch((u,v)=>u===.5?rib:Math.round(v*rows)%2?c:dark,cols,rows,(u,v)=>{
    const k=2*u-1
    return blade(1-v,k*Math.abs(k))
  },.51)
  if(n>5) for(const s of sides) for(let j=1;j<n-1;j++) {
    const t=j/n
    m.face(ink(m),blade(t,s*.82),blade(t+.34/n,s),blade(t+.63/n,s*1.57),blade(t-.23/n,s*1.33))
  }
}

function palm(m:Crown,close:Crown) {
  const path:P[]=Array.from({length:9},(_,i)=>[i*i*.041,2*i-1.32,Math.sin(i*.57)])
  m.inlay(1,()=>m.tube(0x715746,path,t=>.66-.39*t,9))
  for(let j=0;j<14;j++) {
    if(j===10) m.next()
    if(j===3||j===7||j===10) close.next()
    const a=j*2.4
    m.at(pose(...path[8],a),()=>leaf(m,8-j*.19,1.37,6+j*.22,12-j*.55,4))
    close.at(pose(...path[8],a+1.07),()=>leaf(close,8.69-j*.15,1,6.1+j*.24,11.4-j*.45,8))
  }
  m.next()
  for(let j=0;j<9;j++) {
    if(j===4) m.next()
    const a=j*2.4
    const x=Math.sin(a),z=Math.cos(a)
    m.inlay(1,()=>m.tube(0x715746,[[0,1.15,0],[.71*x,.34,.71*z],[1.54*x,-.28,1.54*z]],u=>.37-.21*u,5))
  }
}

function orchids(m:Stone) {
  const path:P[]=Array.from({length:12},(_,j)=>[Math.sin(j*.87)*.44,5.9-j*.42,.31*Math.cos(j)])
  m.inlay(1,()=>m.tube(0x795630,path,()=>.064,6))
  for(let j=2;j<12;j++) {
    const [x,y,z]=path[j]
    m.at(pose(x,y,z,j*2.4),()=>leaf(m,1.09,.32,.69,1.12,4))
    const c=j%3?0xf0a2bf:0xffede2
    m.inlay(2,()=>m.at(pose(x+.14,y,z+.09),()=>{
      // Five cupped petals, deep in the throat and pale at the lip.
      for(let i=0;i<5;i++) m.at(pose(0,0,0).makeRotationZ(i*tau/5),()=>{
        m.patch(u=>shade(0xa8285a,c,Math.min(1,u*1.6)),4,3,(u,v)=>{
          const q=2*v-1,half=.14*Math.sqrt(Math.sin(pi*Math.min(.97,.08+.9*u)))
          return [q*half,u*.31-.05*q*q*u*u,.15*u*u+.07*q*q*u-.03*Math.sin(pi*u)]
        },.3)
      })
      m.oval(0xfeb838,0,0,.1,.089,.096,.109)
    }))
  }
}

export const bake:Bake=async ctx=>{
  const body=new Body(),outline=new Stone('a glimpse')
  palace(ctx,body,outline)
  const land=gardenLands(ctx),r=random('tropic tangles'),flies=new Stone('afterglow')
  const palms:Matrix4[]=[],leaves:Matrix4[]=[],vines:Matrix4[]=[]
  // The second view looks out from a gap in the tangle, not from inside a leaf.
  const [eye,,back]=ctx.site.views[1].eye, clear=(x:number,z:number)=>Math.hypot(x-eye,z-back)>9
  function undergrowth(x:number,z:number,size:number) {
    const turn=r()*tau
    if(clear(x,z)) leaves.push(pose(x,land.height(x,z)-.17,z,turn,size))
  }
  function grow(x:number,z:number,size:number,a:number) {
    if(!clear(x,z)) return
    const y=land.height(x,z)
    palms.push(pose(x,y-.26,z,a,size))
    body.post(x,y-.64,z,.64*size,4.57*size)
    if(palms.length%7===1) {
      outline.rod(0x3b5140,[x,y,z],[x,y+13*size,z],.42,.25,4)
      for(let j=0;j<6;j++) outline.at(pose(x,y+13*size,z,j*tau/6),()=>{
        outline.face(0x36563c,[0,0,0],[-2,1.6,4],[0,-1.6,8],[2,1.6,4])
      })
    }
  }
  for(let i=0;i<326;i++) {
    const x=r()*253-132,z=r()*243-85,d=distance(trail,x,z)
    if(d<7||Math.abs(x)<56&&z> -38&&z<35||!land.soil(x,z)) continue
    grow(x,z,.71+r()*.92,r()*tau)
    undergrowth(x+1,z,.69+r()*.88)
  }
  for(let i=0;i<680;i++) {
    const x=r()*192-92,z=r()*184-38,d=distance(trail,x,z)
    if(d<5.5||d>32&&r()<.6||Math.abs(x)<47&&z> -32&&z<28||!land.soil(x,z)) continue
    undergrowth(x,z,.46+r()*1.1)
    if(d<10) flies.oval(0xffe375,x,land.height(x,z)+1+r()*3,z,.066,.066,.061,5)
  }
  for(const [x,z] of [[-8,34],[-9,39],[-5,44],[10,34],[16,34],[19,40],[24,37],[27,42],[8,54],[23,38],[25,41],[31,58],[32,72],[48,75]]) {
    grow(x,z,.83+r()*.38,x>0?-1.3:1.2)
    for(let i=0;i<5;i++) undergrowth(x+r()*3-1,z+r()*3-1,z>36?1.6:1.23)
    for(const s of sides) {
      const turn=r()*tau
      if(clear(x,z)) vines.push(pose(x+s*.54,land.height(x,z)-.63,z+.17,turn,.94))
    }
  }
  for(const s of sides) for(let i=0;i<5;i++) {
    const x=s*(6.1+i*1.14),z=29+1.92*i
    undergrowth(x,z,.73+r()*.36)
    vines.push(pose(x,land.height(x,z)-.47,z,r()*tau,.83+r()*.21))
  }
  const palmTree=new Crown('canopy'),close=new Crown('split leaves'),fan=new Crown('fan'),vine=new Stone('orchids')
  palm(palmTree,close)
  for(let i=0;i<10;i++) {
    if(i===4||i===6||i===8) fan.next()
    fan.at(pose(0,0,0,i*2.4),()=>leaf(fan,2.74-i*.21,.52,2.18+i*.34,2.22,4))
  }
  orchids(vine)
  repeat(ctx,'foliage-palm',palmTree,palms,47)
  repeat(ctx,'foliage-frond',close,palms,27)
  repeat(ctx,'foliage-fan',fan,leaves,31)
  repeat(ctx,'foliage-orchid',vine,vines,26)
  custom(ctx,'fireflies',flies)
  body.bake(ctx)
  horizon(ctx,outline)
}
