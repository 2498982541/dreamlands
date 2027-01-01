import { MathUtils } from 'three'
import { drone } from '../../audio/scene.ts'
import type { sound } from '../../audio/index.ts'
import { brink } from '../../terrain/field.ts'
import { origin } from './range.ts'
import type { Simulation } from '../../travel/simulation.ts'

export function soundings({ctx,mix}:Awaited<ReturnType<typeof sound>>,sim:Simulation) {
  const song=drone('pillar-song')
  let muted=false
  function hush(silent:boolean) {
    const controls=sim.settings.controls!
    const now=ctx.currentTime
    mix.world.gain.setTargetAtTime(silent?0:controls.ambience/100,now,.045)
    mix.music.gain.setTargetAtTime(silent?0:controls.music/100,now,.045)
    muted=silent
  }
  function update() {
    const {x,z}=sim.position
    const d=x-brink(z)
    const lure=sim.frame==='surface'?MathUtils.smoothstep(d,745,1230)*(1-MathUtils.smoothstep(d,2350,2870)):0
    const u=brink(origin[2])-x, v=origin[2]-z
    song.set(.5*lure,(u*Math.cos(sim.yaw)-v*Math.sin(sim.yaw))/(Math.hypot(u,v)+4))
    // Keep narration independent of the sudden loss of air.
    const silent=sim.journey?.route.id==='black-galley' &&
      (sim.frame==='void' || sim.frame==='surface' && d< -132)
    if(silent || muted) hush(silent)
  }
  return {update,dispose(){
    if(muted) hush(false)
    song.dispose()
  }}
}
