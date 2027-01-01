import { frameToLocal } from '../../core/coordinates.ts'
import type { Simulation } from '../../travel/simulation.ts'
import { end } from './plan.ts'
import { site } from './site.ts'

export function awaken(sim:Simulation) {
  if(sim.frame!=='surface'|| (sim.mode!=='walk' && sim.mode!=='run')) return
  const [x,y,z]=frameToLocal(site,sim.position.toArray())
  if(Math.abs(x)<15 && z<=end && z>end-12 && y<39) {
    sim.world.events.emit('event',{site:site.id,name:'end-of-street'})
    sim.wake()
  }
}
