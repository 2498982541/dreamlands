import type { Simulation } from '../../travel/simulation.ts'
import { tower } from '../../regions/pnath/plan.ts'

// F in the avenue is optional. A walker who explored the side streets
// joins the same ascent on the ramp, without retracing the avenue.
export function enter(sim:Simulation) {
  if(sim.frame!=='underworld' || sim.authority!=='player' || sim.mode!=='walk' && sim.mode!=='run') return
  const x=sim.position.x-tower[0],z=sim.position.z-tower[2]
  if(x< -1.72 || x>5.32 || z>7 || z< -34 || sim.velocity.z>=0) return
  if(Math.abs(sim.position.y-tower[1]-.75*(8-z))>.6) return
  const route=sim.world.routes.find(r=>r.id==='koth')!
  sim.depart({kind:'passage',route,reverse:false,distance:0,ship:undefined,diving:undefined})
  const journey=sim.journey!
  const start=route.segments[0].spans.slice(0,-4).reduce((n,s)=>n+s.length,0)
  journey.distance=start+(8-z)*1.25
  journey.sample()
}
