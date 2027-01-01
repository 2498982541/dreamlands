import { Vector3 } from 'three'
import { respond } from '../../audio/scene.ts'
import type { SiteRuntime } from '../../core/site.ts'
import { origin } from '../../regions/onyx-path/track.ts'
import { actions } from '../../life/mount.ts'
import type { Ride } from './ride.ts'
import { halter } from './model.ts'

export async function mount(rt:SiteRuntime) {
  const line=await halter(rt)
  const hand=new Vector3(), base=new Vector3(...origin)
  let ride:Ride
  const sound=respond(rt.events,{'yak-cry':1.2})
  const off=rt.events.on('tick',()=>{
    const game=window.dreamlands?.game
    if(!game) return
    const sim=game.sim
    if(!ride) {
      ride=sim.ride
      actions.set(ride.animal,b=>{ if(ride.leading) line.tie(b,hand) })
    }
    line.rope.visible=ride.leading
    if(ride.leading) {
      hand.copy(sim.position).sub(base)
      hand.x-=.27
      hand.y+=1
    }
  })
  return ()=>{
    off()
    sound()
    if(ride) actions.delete(ride.animal)
    line.dispose()
  }
}
