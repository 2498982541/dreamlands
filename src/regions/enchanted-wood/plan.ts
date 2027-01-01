import type { Vec3 } from '../../core/frames.ts'
import type { LightProfile, RealmStyle } from '../../core/site.ts'
import { arrival, wood } from '../../routes/threshold/way.ts'
import { road } from '../../terrain/lines.ts'
import roads from '../../../content/world/roads.json' with { type:'json' }

export const origin=wood
export const realm: RealmStyle={ id:'carved',inks:[0x8c9472,0x3fd98a,0xbdffe0],paper:0x9fd8b4,shadowFloor:.03 }
export const light: LightProfile={ name:'Phosphorescence',time:{mode:'fixed',hour:10},sky:true,sun:false,
  direct:0,ambient:0x60779b,horizon:0x0a1a12,hazeDistance:2450 }

export function smooth(t: number) {
  t=Math.min(1,Math.max(0,t))
  return t*t*(3-2*t)
}
export type Line=(readonly [number,number])[]

export const ring={ x:14,z:-12,r:17.5 }, slab={ x:5.6,z:9.3,yaw:.18 }, moon={ x:-13,z:-27 }, council={ x:41,z:-3,yaw:0 }
export const trail: Line=[[arrival[0],arrival[2]],[56,-77],[52,-60],[41,-46],[30,-32],[19,-17],[9,-6],[0,1]]
const local=(points: number[]): Line=>Array.from({length:points.length/2},(_,i)=>
  [(points[2*i]-1000)*16-origin[0],(points[2*i+1]-719)*16-origin[2]] as const)
export const bridge=local(road(roads['Old bridge'])).reverse()
export const garden=local(road(roads.Garden))
export const path: Line=[...trail,...bridge.slice(1)]

export function gap(line: Line,x: number,z: number) {
  let least=Infinity, s=0, at=0, dx=0, dz=1
  for (let i=1;i<line.length;i++) {
    const [a,b]=line[i-1], [c,d]=line[i], l=Math.hypot(c-a,d-b), u=(c-a)/l, w=(d-b)/l
    const t=Math.max(0,Math.min(l,(x-a)*u+(z-b)*w)), r=Math.hypot(x-a-t*u,z-b-t*w)
    if (r<least) { least=r; at=s+t; dx=u; dz=w }
    s+=l
  }
  return { r:least,s:at,dx,dz }
}
export function onPath(s: number) {
  for (let i=1;i<path.length;i++) {
    const [a,b]=path[i-1], [c,d]=path[i], l=Math.hypot(c-a,d-b)
    if (s<=l || i===path.length-1) return { x:a+(c-a)*s/l,z:b+(d-b)*s/l,dx:(c-a)/l,dz:(d-b)/l }
    s-=l
  }
  throw RangeError('path')
}
export const heart=gap(path,0,1).s // metres from the oak to the start of the road
export const open=heart+338 // the last arch over the road

// Down the straight road the day of the plain shows long before the last oak.
export function dawn(x: number,z: number) {
  const a=x-origin[0], b=z-origin[2]
  if (Math.hypot(a,b)>430) return 0
  const {s,r}=gap(path,a,b)
  return smooth((s-heart-175)/110)*smooth((26-r)/14)
}

// The clearing of the elder dancers is trodden level. So is the foot of the hollow oak.
export function ground(x: number,z: number,h: number) {
  const a=smooth((40-Math.hypot(x-ring.x,z-ring.z))/16)
  h+=(0-h)*a
  const b=smooth((15-Math.hypot(x-arrival[0],z-arrival[2]))/11)
  return h+(arrival[1]-h)*b
}

export const span=736, side=500 // the light map, metres and texels
export const kinds=['arch-0','arch-1','arch-2','arch-3','bough-0','bough-1','dead-0','dead-1','log-0','rootwork-0','rootwork-1',
  'crown-0','crown-1','bonnet','puffball','trumpet','coral','bracket','fern','moss','burrow'] as const
export type Kind=typeof kinds[number]
export const record=14 // bytes: x y z lift as int16/64, kind, yaw, scale, tilt x, tilt z, seed
export interface Plant { kind: Kind; x: number; y: number; z: number; lift: number; yaw: number; scale: number; tiltX?: number; tiltZ?: number }
export interface Watcher { at: Vec3; yaw: number; high: boolean; hole: Vec3 }
