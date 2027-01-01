import type { Vec3 } from '../../core/frames.ts'
import type { Lattice } from '../_kit-basalt/lattice.ts'
import { hash } from '../_kit-basalt/lattice.ts'
import { at, type Local } from '../_kit-basalt/units.ts'
import { berth, butchersLane, east, front, level, mainStreet, market, marketLane, mole, moleAt, quay,
  streets, summit, lookout, tavernLane, taverns, west, wharves } from './plan.ts'

// Light that falls out of a room has no flame of its own to draw.
export interface Lamp { at:Vec3; power:number; indoors?:true }
interface Wall { l:Local; x:number; z:number }

// Finds the rock beside a street and keeps the masons' work from overlapping.
export function place(town:Lattice) {
  const taken=taverns.map(({x,z,yaw})=>[x-1.5*Math.sin(yaw),z-1.5*Math.cos(yaw),4.6])
  function wall(x:number,z:number,dx:number,dz:number,half:number,room:number,tall=4.6):Wall | undefined {
    let reach=Infinity, far=0
    for(const s of [-1,-.5,0,.5,1]) {
      let d=0
      for(;d<14;d+=.12) {
        const c=town.near(x+dx*d-dz*s*half,z+dz*d+dx*s*half)
        if(c && !c.open && c.spans.at(-1)![1]>c.floor+tall) break
      }
      reach=Math.min(reach,d)
      far=Math.max(far,d)
    }
    // A cleft or a corner behind the frame would show its back.
    if(far-reach>1.35 || reach>13) return
    const u=x+dx*reach, v=z+dz*reach
    if(taken.some(([a,b,r])=>Math.hypot(u-a,v-b)<r+room)) return
    taken.push([u,v,room])
    return { l:at([u,level(v),v],Math.atan2(-dx,-dz)),x:u,z:v }
  }
  return { wall }
}
type Ground=ReturnType<typeof place>

type Way=readonly (readonly [number,number,number])[]
function* beside(way:Way,step:number,start:number) {
  let left=start, n=0
  for(let i=1;i<way.length;i++) {
    const [a,b]=way[i-1], [c,d]=way[i]
    const l=Math.hypot(c-a,d-b), dx=(c-a)/l, dz=(d-b)/l
    for(;left<l;left+=step,n++) yield { x:a+dx*left, z:b+dz*left, dx, dz, n }
    left-=l
  }
}

export function bays(ground:Ground) {
  const out:Wall[]=[]
  const add=(way:Way,step:number,start:number,sides:readonly number[])=>{
    for(const p of beside(way,step,start)) for(const s of sides) {
      const w=ground.wall(p.x,p.z,-p.dz*s,p.dx*s,1.4,1.7)
      if(w) out.push(w)
    }
  }
  add(tavernLane,7.4,5,[-1,1])
  for(const x of [-56,-34,16,44,58]) { const w=ground.wall(x,145,0,-1,1.4,1.7); if(w) out.push(w) }
  add(mainStreet,41,64,[-1,1])
  return out
}

export function brackets(ground:Ground) {
  const out:Wall[]=[]
  for(const [way,step] of [[mainStreet,15],[tavernLane,12.5],[marketLane,15],[butchersLane,17]] as const)
    for(const p of beside(way,step,way===mainStreet ? 12 : 6)) {
      const sides=way===mainStreet ? [-1,1] : [p.n%2 ? 1 : -1]
      for(const s of sides) {
        const w=ground.wall(p.x+p.dx*(s>0 ? 3 : 0),p.z+p.dz*(s>0 ? 3 : 0),-p.dz*s,p.dx*s,.25,.7)
        if(w) out.push(w)
      }
    }
  for(let x=-90;x<130;x+=18) { const w=ground.wall(x,145,0,-1,.25,.7); if(w) out.push(w) }
  for(const [x,dx] of [[-16,-1],[16,1]]) { const w=ground.wall(x,-3,dx,.3,.25,.7); if(w) out.push(w) }
  return out
}

export function doors(ground:Ground) {
  const out:Wall[]=[]
  for(const [way,step] of [[mainStreet,11],[marketLane,13],[butchersLane,12],[tavernLane,10]] as const)
    for(const p of beside(way,step,8)) for(const s of [-1,1]) {
      if(hash(p.n,s,60)<.25) continue
      const w=ground.wall(p.x,p.z,-p.dz*s,p.dx*s,.9,1.2)
      if(w) out.push(w)
    }
  for(let a=0;a<9;a++) {
    const t=a*2*Math.PI/9+.3, w=ground.wall(market.x,market.z,Math.sin(t),Math.cos(t),.9,1.2)
    if(w) out.push(w)
  }
  return out
}

// Windows of the upper floors. Whoever built them never looked at the house next door.
export function casements(ground:Ground) {
  const out:{ l:Local; awake:boolean; seed:number }[]=[]
  let n=0
  for(const [way,step,start] of [[mainStreet,4.6,14],[tavernLane,4.4,4],[marketLane,4.8,5],[butchersLane,5,3]] as const)
    for(const p of beside(way,step,start)) for(const s of [-1,1]) {
      const pick=hash(p.n,s,61)
      if(pick<.3) continue
      const y=4.3+1.5*hash(p.n,s,62), w=ground.wall(p.x,p.z,-p.dz*s,p.dx*s,.55,1.05,y+3.4)
      if(!w) continue
      const up=(k:number):Local=>(a,b,c)=>w.l(a,b+k,c)
      out.push({ l:up(y),awake:hash(p.n,s,63)<.24,seed:n++ })
    }
  for(let x=west+14;x<east-4;x+=5.5) {
    const w=Math.abs(x)>12 && hash(x,3,64)>.35 && ground.wall(x,145,0,-1,.55,1.05,8.6)
    if(w) out.push({ l:(a,b,c)=>w.l(a,b+4.9+hash(x,4,64),c),awake:hash(x,5,64)<.28,seed:n++ })
  }
  return out
}
export function hoists(ground:Ground) {
  const out:Wall[]=[]
  for(const x of [-76,-51,31,53,79,104]) { const w=ground.wall(x,145,0,-1,.3,1.3,7.6); if(w) out.push(w) }
  return out
}

// Pairs of lights on the pier, beyond the edge of the planks.
const pier=[178.5,188,197.5,207,216.5,226]
const moleLights=[190,216,242,268]
export const posts:{ at:Vec3; height:number; foot:number; power:number }[]=[
  ...pier.flatMap(z=>[-2.95,2.95].map(x=>({ at:[x,1.15,z] as Vec3,height:2.7,foot:-5,power:1.2 }))),
  ...[-2.95].map(x=>({ at:[x,1.15,234.4] as Vec3,height:2.7,foot:-5,power:1.2 })),
  ...[16,32,48].map(x=>({ at:[x,1.15,berth-9.15] as Vec3,height:2.7,foot:-5,power:.8 })),
  ...[-10,10].flatMap(x=>[149.5,170].map(z=>({ at:[x,quay,z] as Vec3,height:3.1,foot:0,power:1 }))),
  ...wharves.map(x=>({ at:[x,quay,front+26] as Vec3,height:2.8,foot:0,power:.8 })),
  ...moleLights.map(z=>{
    const x=[...mole].reduce((x,_,i)=>i && z>=mole[i-1][1] && z<=mole[i][1]
      ? mole[i-1][0]+(mole[i][0]-mole[i-1][0])*(z-mole[i-1][1])/(mole[i][1]-mole[i-1][1]) : x,-94)
    const p=x-3
    return { at:[p,moleAt(x,z).height,z] as Vec3,height:2.9,foot:0,power:.8 }
  }),
  { at:[lookout.x+4.6,summit,lookout.z-3.2],height:2.8,foot:0,power:.7 },
  { at:[-4.7,level(5),4.6],height:3.3,foot:0,power:1.6 },{ at:[5.3,level(5),6],height:3.3,foot:0,power:1.6 },
  { at:[6,level(0),-22],height:3.2,foot:0,power:1.2 },{ at:[-10.6,level(0),-20],height:3.2,foot:0,power:1.2 },
]

const ring=[[-1.15,10.6,0],[-.45,11.4,1],[.3,11,2],[.82,11.2,3],[1.8,10.8,4],[2.2,11,0],[2.85,11.3,1]]
export const stalls=[
  ...ring.map(([a,r,goods])=>({ x:market.x+r*Math.cos(a),z:market.z+r*Math.sin(a),yaw:Math.atan2(-Math.cos(a),-Math.sin(a)),goods })),
  { x:market.x-1.6,z:market.z-1.5,yaw:.5,goods:4 },{ x:market.x+2.4,z:market.z+1.9,yaw:.5+Math.PI,goods:0 },
  // The jewellers have to live with their customers.
  { x:-19.2,z:146.4,yaw:.1,goods:3 },
]

export const bollards:Vec3[]=[]
for(let x=west+6;x<east-2;x+=11) if(Math.abs(x)>4 && wharves.every(w=>Math.abs(x-w)>3.6)) bollards.push([x,quay,front-1.3])
for(const x of wharves) for(const z of [front+8,front+18]) bollards.push([x+(z%2 ? 1.9 : -1.9),quay,z])
for(const z of [203,229,255,277]) for(const dx of [2.9]) {
  let best:Vec3=[0,0,0], gap=9
  for(let x=-110;x<-80;x+=.5) { const g=Math.abs(moleAt(x+dx,z).gap+3.8); if(g<gap) { gap=g; best=[x+dx,moleAt(x,z).height,z] } }
  bollards.push(best)
}

export const crates:{ at:Vec3; yaw:number; kind:'crate'|'cask'|'coil' }[]=[]
const kinds=['crate','cask','coil','crate','coil'] as const
for(let i=0;i<34;i++) {
  const x=west+8+(east-west-16)*(i+.6*hash(i,1,70))/34, z=i%3 ? 172.5+2*hash(i,2,70) : 145.6+1.8*hash(i,3,70)
  // Nothing lies about near the black ship: not one crate is ever sent aboard.
  if(Math.abs(x)<23 || streets(x,z)>-1 || taverns.some(t=>Math.hypot(x-t.x,z-t.z)<6)) continue
  crates.push({ at:[x,quay,z],yaw:hash(i,4,70)*3,kind:kinds[i%5] })
}
