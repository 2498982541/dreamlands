import { MathUtils, Vector3 } from 'three'
import { localToFrame } from '../core/coordinates.ts'
import { frames, type FrameId, type Vec3 } from '../core/frames.ts'
import type { SiteDef } from '../core/site.ts'
import type { Terrain } from '../terrain/index.ts'
import type { Area } from './visits.ts'

export interface Perch { frame:FrameId; position:Vec3; yaw:number; pitch:number }

// Where free flight sets the traveller down: in the air beside a place, looking at it.
export function perch(area:Area,site:SiteDef|undefined,terrain:Pick<Terrain,'sample'|'water'>):Perch {
  const {id,frame,point,reach}=area
  const view=site?.views[0]
  // The stair is indoors: the site's own view is the one spot known to be open.
  if(frame==='threshold') {
    const eye=localToFrame(site!,view!.eye),aim=localToFrame(site!,view!.target)
    const x=aim[0]-eye[0],z=aim[2]-eye[2]
    return {frame,position:eye,yaw:Math.atan2(-x,-z),pitch:Math.atan2(aim[1]-eye[1],Math.hypot(x,z))}
  }
  const surface=(x:number,z:number)=>{
    const ground=terrain.sample(frame,x,z),water=terrain.water(frame,x,z)
    return Math.max(ground.hasGround ? ground.height : -Infinity,water?.level ?? -Infinity)
  }
  const look=point.clone()
  look.y=Math.max(look.y,surface(look.x,look.z))+8
  // The site's first view says from which side, and how far off, the place shows best.
  const own=site?.id===id && view ? localToFrame(site,view.eye) : undefined
  const bearing=own ? Math.atan2(own[0]-point.x,own[2]-point.z) : Math.PI/4
  const distance=MathUtils.clamp(own ? Math.hypot(own[0]-point.x,own[2]-point.z) : reach,70,420)
  const eye=new Vector3(),step=new Vector3()
  // Level with the roofs first, then steeper, then from further round.
  for(const rise of [.55,.9,1.5,2.4]) for(let turn=0;turn<12;turn++) {
    const yaw=bearing+(turn%2 ? 1 : -1)*Math.ceil(turn/2)*Math.PI/6
    eye.set(point.x+distance*Math.sin(yaw),look.y+Math.max(28,distance*rise),point.z+distance*Math.cos(yaw))
    if(eye.y<surface(eye.x,eye.z)+24 || eye.y>=frames[frame].bounds[1]-10) continue
    let clear=true
    for(let i=1;clear && i<32;i++) {
      step.lerpVectors(eye,look,i/36)
      clear=step.y>surface(step.x,step.z)+2
    }
    if(clear) return face(frame,eye,look,yaw)
  }
  // Walled in on every side: straight above.
  eye.set(point.x,look.y+distance*1.5,point.z+distance*.2)
  return face(frame,eye,look,0)
}

function face(frame:FrameId,eye:Vector3,look:Vector3,yaw:number):Perch {
  return {frame,position:eye.toArray(),yaw,pitch:-Math.atan2(eye.y-look.y,Math.hypot(eye.x-look.x,eye.z-look.z))}
}
