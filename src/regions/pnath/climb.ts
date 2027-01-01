import { MathUtils } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { route as ladder } from '../../routes/ladder/route.ts'
import { vale, crag } from './plan.ts'
import { drone } from '../../audio/scene.ts'

export function ascend(rt:SiteRuntime) {
  const call=drone('ghoul-meep',rt.events,18.9)
  const off=rt.events.on('tick',()=>{
    const sim=window.dreamlands?.game?.sim
    if(!sim) return
    const {x,y,z}=sim.position
    const d=Math.hypot(x-vale[0],y-vale[1],z-vale[2]+33)
    call.set(sim.frame==='underworld'?.12*(1-MathUtils.smoothstep(d,3,39)):0)
  })
  const light=beforePlants(rt.gpu,({scene,uniforms:u})=>{
    const game=window.dreamlands?.game,j=game?.sim.journey
    if(!game || !j?.active || j.route.id!==ladder.id) return
    const h=Math.abs(j.position.y-(j.index?crag:vale)[1])
    scene.getObjectByName('firmament')!.visible=false
    u.uHazeDistance.value=14+19*(1-MathUtils.smoothstep(h,1,23))
    u.uHorizon.value.setHex(0)
    if(!j.index || h>4) game.terrain.root.getObjectByName('underworld')!.visible=false
    for(const e of game.stream.entries) if(e.site.id!==(j.index?'ghoul-crag':'pnath')) e.stream.root.visible=false
  })
  return ()=>{off();light();call.dispose()}
}
