import { Vector3 } from 'three'
import type { RenderPose } from '../../app/pose.ts'
import { footfall } from '../../routes/threshold/way.ts'
import { plankHeight } from '../../terrain/decks.ts'
import type { createWorld } from '../../terrain/index.ts'
import type { Simulation } from '../../travel/simulation.ts'

// Work in the same tread coordinates as routes/scenery. The long steps at Koth
// have a worn ramp along the centre where the traveller walks.
export function footing(sim:Simulation,pose:RenderPose,terrain:Awaited<ReturnType<typeof createWorld>>) {
  const {position:p}=pose
  const hit=new Vector3(), direction=new Vector3()
  function height(x:number,z:number) {
    const {frame,journey:j}=sim
    if(j?.active) {
      const part=j.segment, id=j.route.id
      const n=Math.ceil(part.length/.44)
      const h=Math.hypot(j.direction.x,j.direction.z)
      const s=j.distance-part.start-z*(j.reverse ? -1 : 1)/h
      const ramp=id==='koth'
      const d=ramp ? s : (Math.floor(s*n/part.length)+.5)*part.length/n
      part.at(Math.max(0,Math.min(part.length,d)),hit,direction)
      return hit.y-p.y-(ramp ? 0 : .06)
    }
    const a=Math.cos(pose.facing), b=Math.sin(pose.facing)
    const u=p.x+x*a+z*b, v=p.z+z*a-x*b
    if(frame==='threshold') return footfall(u,v)-p.y
    return Math.max(terrain.sample.height(frame,u,v),plankHeight(frame,u,p.y,v),
      sim.world.contact.floor(frame,hit.set(u,p.y,v),.52,1,0))-p.y
  }
  return height
}
