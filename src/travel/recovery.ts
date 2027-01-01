import { MathUtils, Vector3 } from 'three'
import roads from '../../content/world/roads.json' with {type:'json'}
import { chartX, chartZ } from '../terrain/field.ts'
import { road } from '../terrain/lines.ts'
import { clearQuays } from '../terrain/decks.ts'
import type { FrameId, Vec3 } from '../core/frames.ts'
import type { Contact } from './collision.ts'
import { afloat } from './navigation.ts'
import type { Hull } from '../vehicles/yard.ts'

const {units: _units,...chartedRoads}=roads
const roadsXZ=Object.values(chartedRoads).map(line=>road(line).map((v,i)=>i%2 ? chartZ(v) : chartX(v)))

// Whatever holds the traveller is here, so the way out starts a few paces off.
const step=5

export function roadFooting(contact:Contact,p:Vector3) {
  const q=new Vector3()
  let best=65**2, found:Vector3|undefined
  for (const line of roadsXZ) for (let i=2;i<line.length;i+=2) {
    const x=line[i-2],z=line[i-1],dx=line[i]-x,dz=line[i+1]-z
    const length=Math.hypot(dx,dz), near=((p.x-x)*dx+(p.z-z)*dz)/(length*length)
    for (const shift of [0,-1,1]) {
      const t=MathUtils.clamp(near+shift*(step+1)/length,0,1)
      q.set(x+t*dx,p.y,z+t*dz)
      const d=(q.x-p.x)**2+(q.z-p.z)**2
      if (d<step*step || d>=best || !contact.openFooting('surface',q,true)) continue
      best=d
      found=q.clone()
    }
  }
  return found
}

function bearings(accept:(x:number,z:number)=>boolean,p:Vector3,limit:number,from=0) {
  for (let r=from;r<=limit;r+=Math.max(1,r/10)) {
    const count=Math.min(48,Math.max(1,Math.ceil(r*6)))
    for (let i=0;i<count;i++) {
      const a=i*2*Math.PI/count
      if (accept(p.x+r*Math.cos(a),p.z+r*Math.sin(a))) return true
    }
  }
  return false
}

export function openFooting(contact:Contact,frame:FrameId,p:Vector3,refuges:Vec3[]) {
  const q=new Vector3(), openSky=frame==='surface'||frame==='moon'||frame==='sunset'
  const away=(x:number,z:number)=>Math.hypot(x-p.x,z-p.z)>=step-.01
  const test=(x:number,z:number)=>contact.openFooting(frame,q.set(x,p.y,z),openSky)
  if (bearings(test,p,160,step)) return q
  for (const refuge of refuges) {
    const origin=new Vector3(...refuge)
    if (bearings((x,z)=>away(x,z) && contact.openFooting(frame,q.set(x,origin.y,z),openSky),origin,160)) return q
  }
  return contact.retreat(frame,p,new Vector3())
}

export function openWater(contact:Contact,p:Vector3,yaw:number,hull:Hull,course:Vec3[],ships:Vector3[]) {
  const q=new Vector3(), probe=new Vector3(), velocity=new Vector3()
  const sin=Math.sin(yaw),cos=Math.cos(yaw)
  const safe=(x:number,z:number)=>{
    const {terrain}=contact, water=terrain.water('surface',x,z)
    if (!water || Math.abs(water.level-p.y)>3 || water.depth<1.8 ||
        !afloat(terrain,x,z,sin,cos,hull) ||
        !clearQuays(x-hull.bow*sin,z-hull.bow*cos,sin,cos,hull.bow+hull.stern,hull.beam) ||
        ships.some(s=>Math.hypot(x-s.x,z-s.z)<hull.bow+hull.stern)) return false
    for (let i=-hull.bow;i<=hull.stern;i+=4) for (const j of [-hull.beam,0,hull.beam])
      if (terrain.reef(x+i*sin+j*cos,z+i*cos-j*sin)) return false
    q.set(x,water.level,z)
    contact.sail(probe.copy(q),velocity.set(-.02*sin,0,-.02*cos),1,yaw,yaw,hull)
    return velocity.lengthSq()>0
  }
  if (bearings(safe,p,240,20)) return q
  for (const [x,y,z] of course)
    if (bearings(safe,new Vector3(x,y,z),80)) return q
}
