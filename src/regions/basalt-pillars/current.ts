import { brink } from '../../terrain/field.ts'
import type { Simulation } from '../../travel/simulation.ts'

// A returning roller sends a free keel back into deep water. Contact.sail
// turns the hull with its usual angular limit and the gaze stays free.
export function turnBack(sim:Simulation) {
  if(sim.frame!=='surface' || sim.mode!=='aboard' || sim.authority!=='player') return
  const {x,z}=sim.vehicle!.position
  if(x-brink(z)>43) return
  const v=sim.velocity
  const slope=(brink(z+1)-brink(z-1))*.5
  const speed=v.x-v.z*slope
  if(speed>=0) return
  const push=(19-speed)/(1+slope*slope)
  v.x+=push
  v.z-=push*slope
}
