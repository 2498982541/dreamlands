import type { Vec3 } from '../../core/frames.ts'
import { mapToFrame } from '../../core/coordinates.ts'
import { docks } from '../../terrain/decks.ts'
import type { TerrainPatch } from '../../core/site.ts'

// Town metres: the mapped place is the origin, the pier runs along +Z.
const dock=docks.get('dylath-leen')!
export const port={ origin:mapToFrame('surface',.477,.7051), yaw:Math.atan2(-dock.dx,-dock.dz) }
export const berth=Math.hypot(dock.x-port.origin[0],dock.z-port.origin[2])

export const clamp=(t:number)=>Math.max(0,Math.min(1,t))
export const smooth=(t:number)=>{ const x=clamp(t); return x*x*(3-2*x) }
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t

export const quay=1.3, front=178
// One long fall from the gate to the quay, so that the ship stands in the end of the street.
export function level(z:number) {
  return mix(11,quay,clamp((z-14)/126))
}

export type Point=readonly [x:number,z:number]
type Way=readonly (readonly [x:number,z:number,half:number])[]
export const mainStreet:Way=[[0,8,4.6],[0,40,5.6],[0,90,9],[0,142,15]]
export const tavernLane:Way=[[-46,146,3.4],[-42,130,2.9],[-52,113,3],[-43,95,2.8],[-27,82,2.9],[-30,65,2.7],[-14,54,2.8],[0,50,3]]
export const marketLane:Way=[[0,31,3],[18,27,2.8],[36,33,2.9],[52,38,3.6]]
export const butchersLane:Way=[[70,50,3.4],[86,66,2.7],[78,84,2.6],[88,103,2.7],[84,124,2.8],[90,146,3.4]]
export const lanes=[mainStreet,tavernLane,marketLane,butchersLane]
export const market={ x:66, z:38, r:16.5 }
export const forecourt={ x:3, z:-9, r:19 }
// The room where the cats set the traveller down lies in the wing beside the gate.
export const inn={ x:-12, half:4.6, depth:5, height:4.9 }
export function atInn(x:number,z:number):[number,number] {
  const c=Math.cos(port.yaw), s=Math.sin(port.yaw)
  return [x*c+z*s-inn.x,z*c-x*s]
}
export const wharves=[-82,-62,38,66,96,118]
export const west=-100, east=132
export const steps:Point[]=[[-51,108],[-66,101],[-77,92],[-91,95],[-99,109],[-93,124],[-79,129],[-69,119]]
export const lookout={ x:-82, z:110, r:6.2 }
export const mole:Way=[[-94,170,4],[-106,208,3.8],[-104,250,3.8],[-90,286,4]]
export const moleTop=3.1
export const lighthouse={ x:-82, z:300, r:13 }

export function along(way:Way | readonly Point[],x:number,z:number) {
  let best=Infinity, half=0, run=0, at=0, side=0
  for(let i=1;i<way.length;i++) {
    const [a,b,h=0]=way[i-1], [c,d,k=0]=way[i]
    const l=Math.hypot(c-a,d-b)
    const t=clamp(((x-a)*(c-a)+(z-b)*(d-b))/(l*l))
    const e=Math.hypot(x-a-t*(c-a),z-b-t*(d-b))
    if(e-mix(h,k,t)<best-half) { best=e; half=mix(h,k,t); at=run+t*l; side=(x-a)*(d-b)-(z-b)*(c-a) }
    run+=l
  }
  return { gap:best-half, distance:best, at, side }
}
export function rectangle(x:number,z:number,l:number,b:number,r:number,f:number) {
  return Math.max(l-x,x-r,b-z,z-f)
}
const disc=(x:number,z:number,c:{x:number;z:number;r:number})=>Math.hypot(x-c.x,z-c.z)-c.r

// Signed distance to the nearest open ground. The mole and the stair have their own heights.
export function streets(x:number,z:number) {
  const [u,v]=atInn(x,z)
  const wing=Math.min(rectangle(u,v,-11.5,-5.6,6.4,14),rectangle(u,v,-9,-7.6,3.6,0))
  if(wing<0 && x<-5) return -wing
  return Math.min(...lanes.map(w=>along(w,x,z).gap),disc(x,z,market),disc(x,z,forecourt),
    rectangle(x,z,west,141,east,front),...wharves.map(c=>rectangle(x,z,c-2.7,front-2,c+2.7,front+27)))
}

// Signed distance to the outline of the built town, negative within.
export function town(x:number,z:number) {
  const wing=14-26*smooth((Math.abs(x)-14)/34)+46*smooth((Math.abs(x)-70)/70)
  const ragged=4*Math.sin(x*.11)+3*Math.sin(z*.17+x*.05)
  return Math.max(wing-z,z-(front-3),-122-x,x-142)+ragged*.6
}

// The spiral climbs in treads of half a metre from the lane to the broken tower.
export const climb={ tread:.5, rise:.16, landing:1.7, half:1.4, foot:level(108) }
export const summit=(()=>{
  let y=climb.foot
  for(let i=1;i<steps.length;i++) y+=flight(i).count*climb.rise
  return y+last().count*climb.rise
})()
export function flight(i:number) {
  const [a,b]=steps[i-1], [c,d]=steps[i]
  const l=Math.hypot(c-a,d-b), dx=(c-a)/l, dz=(d-b)/l
  const from=i===1 ? 2 : climb.landing
  return { x:a+dx*from, z:b+dz*from, dx, dz, count:Math.floor((l-from-climb.landing)/climb.tread) }
}
function last() {
  const [a,b]=steps.at(-1)!
  const l=Math.hypot(lookout.x-a,lookout.z-b), dx=(lookout.x-a)/l, dz=(lookout.z-b)/l
  return { x:a+dx*climb.landing, z:b+dz*climb.landing, dx, dz, count:Math.floor((l-climb.landing-lookout.r+.8)/climb.tread) }
}
export const flights=[...steps.slice(1).map((_,i)=>flight(i+1)),last()]

// Height of the stair under a point, with its distance from the middle line.
export function stair(x:number,z:number) {
  let y=climb.foot, best={ distance:Math.hypot(x-steps[0][0],z-steps[0][1]), height:y }
  for(const [i,f] of flights.entries()) {
    const l=f.count*climb.tread
    const s=(x-f.x)*f.dx+(z-f.z)*f.dz, t=clamp(s/l)
    const d=Math.hypot(x-f.x-f.dx*l*t,z-f.z-f.dz*l*t)
    if(d<best.distance) best={ distance:d, height:y+t*f.count*climb.rise }
    y+=f.count*climb.rise
    const next=steps[i+1]
    if(next) {
      const e=Math.hypot(x-next[0],z-next[1])
      if(e<best.distance) best={ distance:e, height:y }
    }
  }
  return best
}

export function moleAt(x:number,z:number) {
  const w=along(mole,x,z), head=disc(x,z,lighthouse)
  return { gap:Math.min(w.gap,head), height:mix(quay,moleTop,smooth(w.at/22)), head,
    seaward:head<w.gap ? z>lighthouse.z-6 : w.side<0 }
}

export interface Front { x:number; z:number; yaw:number }
// Taverns face the crooked lane and the quay. Yaw turns +Z towards the street.
const facing=(x:number,z:number,dx:number,dz:number):Front=>({x,z,yaw:Math.atan2(dx,dz)})
export const taverns:Front[]=[
  facing(-49.7,123,.86,-.51),facing(-43.4,105.4,-.894,-.447),facing(-37.1,86,.63,.777),
  facing(-26.5,58.4,.566,.824),facing(-27,140.6,0,1),facing(-68,140.6,0,1),facing(28,140.6,0,1),
]
export const room={ half:3.4, depth:7, height:3.75 }
export function indoors({x,z,yaw}:Front,p:number,q:number):[number,number] {
  const c=Math.cos(yaw), s=Math.sin(yaw)
  return [c*(p-x)-s*(q-z),s*(p-x)+c*(q-z)]
}
export function outdoors({x,z,yaw}:Front,u:number,y:number,v:number):Vec3 {
  const c=Math.cos(yaw), s=Math.sin(yaw)
  return [x+c*u+s*v,y,z-s*u+c*v]
}

export const terrain:TerrainPatch={
  bounds:[-200,-80,200,350], priority:12, feather:12,
  sample(x,z,base) {
    const open=streets(x,z), built=Math.min(open,town(x,z)+5)
    // The stones themselves are the ground in the town. At its edge the turf
    // meets the paving at the same height.
    const excluded=Math.min(open,town(x,z)+1.5)<-.8 && z<front-1.5
    let height=mix(base,level(z),z<8 ? smooth((26-built)/24) : smooth((16-built)/15))
    // Dredge the basin in front of the quay. The old beach would dam the wharves.
    const basin=smooth((z-front+3)/2)*smooth((x-west+34)/16)*smooth((east+10-x)/16)*smooth((262-z)/40)
    height=mix(height,Math.min(base,-6.5),basin)
    const m=moleAt(x,z)
    if(z>front-6) height=Math.max(height,Math.min(m.height-.9-Math.max(0,m.gap)*1.15,mix(1.2,m.height-.9,smooth((-m.gap)/3))))
    return { height, ground:'basalt', wetness:clamp(1-height*.4)*.6, excluded }
  },
}
