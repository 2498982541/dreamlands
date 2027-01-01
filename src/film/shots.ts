import { MathUtils, Vector3 } from 'three'
import { localToFrame, type Placement } from '../core/coordinates.ts'
import type { FrameId, Vec3 } from '../core/frames.ts'
import type { SiteDef } from '../core/site.ts'
import type { Kind } from '../travel/vehicles.ts'

export interface Key {
  at: number
  view?: string
  eye?: Vec3
  target?: Vec3
  fov?: number
  roll?: number
}
interface Move {
  push?: number
  truck?: number
  crane?: number
  orbit?: number
  tilt?: number
  zoom?: number
}
type Traveller = { passage: string; from: number; segment?: number } |
  { at: Vec3; to?: Vec3; start?: number; end?: number; yaw?: number; ride?: Kind }
export interface Grade { balance?: Vec3; saturation?: number; contrast?: number }
export interface Shot {
  id: string
  chapter: number
  seconds: number
  black?: boolean
  title?: string[]
  frame?: FrameId
  hour?: number | [number,number]
  day?: number
  elapsed?: number
  place?: string
  view?: string
  keys?: Key[]
  move?: Move
  easeIn?: boolean
  easeOut?: boolean
  follow?: 'traveller' | 'ship' | 'shantak'
  traveller?: Traveller
  people?: boolean
  animals?: boolean
  events?: {site:string; name:string; at:number}[]
  aperture?: number
  focus?: number | Vec3
  focusTo?: number | Vec3
  exposure?: number | [number,number]
  fade?: [number,number]
}

export const degrees=MathUtils.degToRad
const up=new Vector3(0,1,0)

export function track(s:Shot,sites:Record<string,SiteDef>) {
  const view=(name:string)=>{
    const [id,n]=name.split(':')
    const found=sites[id]?.views[Number(n)]
    if (!found) throw Error(s.id+': no view '+name)
    return {site:sites[id],found}
  }
  const home=s.place ?? (s.view ?? s.keys?.find(k=>k.view)?.view)?.split(':')[0]
  const placement:Placement=home ? sites[home] : {origin:[0,0,0],yaw:0}
  const frame=s.frame ?? (home ? sites[home].frame : 'surface')
  const keys:Key[]=s.keys ?? (s.view ? [{at:0,view:s.view}] : [])
  if (!keys.length || keys[0].at!==0 || keys.some((k,i)=>i && k.at<=keys[i-1].at) ||
      keys.length>1 && keys.at(-1)!.at!==s.seconds) throw Error(s.id+': camera times must run from 0 to seconds')
  // A follow shot's places are offsets from the subject; every other key is brought into the frame here.
  const rows=keys.map(k=>{
    const base=k.view ? view(k.view) : undefined
    const eye=k.eye ?? base?.found.eye, target=k.target ?? base?.found.target, fov=k.fov ?? base?.found.fov
    if (!eye || !target || !fov) throw Error(s.id+': a key needs a view, or eye, target and fov')
    const from=base?.site ?? placement
    const at=(p:Vec3)=>s.follow ? p : localToFrame(from,p)
    return [...at(eye),...at(target),fov,k.roll??0]
  })
  const last=keys.length-1
  // Tangents are per second, so speed stays continuous across segments of unequal length.
  const tangent=rows.map((row,i)=>{
    const a=Math.max(0,i-1),b=Math.min(last,i+1)
    return row.map((_,j)=>!last || !i && s.easeIn || i===last && s.easeOut ? 0 :
      (rows[b][j]-rows[a][j])/(keys[b].at-keys[a].at))
  })
  function sample(t:number) {
    if (!last) return rows[0]
    let i=0
    while(i+1<last && keys[i+1].at<t) i++
    const h=keys[i+1].at-keys[i].at,u=(t-keys[i].at)/h,v=1-u
    return rows[i].map((x,j)=>x*v*v*(1+2*u)+rows[i+1][j]*u*u*(1+2*v)+
      h*u*v*(v*tangent[i][j]-u*tangent[i+1][j]))
  }
  const point=(p:Vec3)=>new Vector3(...localToFrame(placement,p))
  function camera(t:number,subject:Vector3,yaw:number) {
    const values=sample(t), eye=new Vector3().fromArray(values), target=new Vector3().fromArray(values,3)
    if (s.follow) {
      eye.applyAxisAngle(up,yaw).add(subject)
      target.applyAxisAngle(up,yaw).add(subject)
    }
    const u=t/s.seconds,v=1-u
    const f=u*u*(1+2*v)+u*v*((s.easeIn?0:v)-(s.easeOut?0:u))
    const {push=0,truck=0,crane=0,orbit=0,tilt=0,zoom=0}=s.move??{}
    eye.sub(target).applyAxisAngle(up,degrees(orbit*f)).add(target)
    const front=target.clone().sub(eye).normalize(),right=front.clone().cross(up).normalize()
    const delta=front.multiplyScalar(push*f).addScaledVector(right,truck*f).addScaledVector(up,crane*f)
    return {eye:eye.add(delta),target:target.add(delta),fov:values[6]-zoom*f,
      roll:degrees(values[7]),tilt:degrees(tilt*f)}
  }
  return {camera,point,frame}
}
