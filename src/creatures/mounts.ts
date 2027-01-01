import type { RenderPose } from '../app/pose.ts'
import type { SiteDef } from '../core/site.ts'
import { stock } from '../life/mount.ts'
import type { Resources } from '../render/resources.ts'
import { horse } from '../travel/horse.ts'
import type { Rig } from '../travel/models.ts'
import type { Simulation } from '../travel/simulation.ts'
import type { Vehicle } from '../travel/vehicles.ts'
import { shantaks } from './shantak/mount.ts'

export async function mounts(gpu:Resources,site:SiteDef,sim:Simulation,pose:RenderPose) {
  const birds=await shantaks(gpu,site)
  const remove=[birds.dispose]
  async function create(v:Vehicle):Promise<Rig | undefined> {
    const {kind}=v
    if(kind==='galley' || kind==='black') return
    if(kind==='horse') {
      await gpu.queue.turn()
      return horse()
    }
    if(kind==='shantak') {
      const bird=birds.create()
      return {...bird,animate(time:number){
        bird.animate(time,sim.vehicle===v ? sim.spread : 0)
      }}
    }
    const rig=await stock(gpu,site,pose,kind,v,sim.ride)
    remove.push(rig.dispose)
    return rig
  }
  const rigs=await Promise.all(sim.vehicles.map(create))
  return {rigs,dispose(){ for(const free of remove) free() }}
}
