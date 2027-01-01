import type { Object3D } from 'three'
import { beforePlants } from '../../render/extensions/flora.ts'
import type { SiteRuntime } from '../../core/site.ts'
import { smooth } from '../../terrain/field.ts'

// The route also carries a port through the void. Leave it behind at the change of frame.
export function landing({gpu,events}:SiteRuntime) {
  let distant:Object3D | undefined, marker:Object3D | undefined
  let turn:number|undefined
  // As the keel turns parallel to the landing keep the gangway in view. Preserve mouse input.
  const steer=events.on('tick',()=>{
    const sim=window.dreamlands?.game?.sim
    if(!sim || sim.frame!=='moon' || sim.journey?.route.id!=='black-galley') {
      turn=undefined
      return
    }
    const left=sim.journey.route.length-sim.journey.distance
    const angle=smooth((43-left)/40)*Math.PI*.5
    sim.yaw+=(turn??angle)-angle
    turn=angle
  })
  const stop=beforePlants(gpu,({frame,scene})=>{
    if(frame==='moon') {
      distant??=scene.getObjectByName('grey-port')
      if(distant) distant.visible=false
      marker??=scene.getObjectByName('black-galley-exit')
      if(marker) marker.visible=false
    } else if(distant) distant.visible=true
  })
  return ()=>{steer();stop();if(distant) distant.visible=true}
}
