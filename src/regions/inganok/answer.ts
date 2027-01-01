import { frameToLocal } from '../../core/coordinates.ts'
import type { SiteRuntime } from '../../core/site.ts'
import { murmur, voice } from '../../audio/scene.ts'

// The bell is the one in the music of the north. The horns at the gates answer
// first, then the bowed strings and the two choirs in the lower wards.
const reply=[['inganok-bell',0,2.4],['inganok-horns',2.2,1.2],['inganok-viols',5.62,1],['inganok-voices',7.41,1.1]] as const

export async function answer(rt:SiteRuntime) {
  const [water,inn]=await Promise.all([
    murmur(rt,'river',(x,z)=>.38*Math.max(0,1-Math.hypot(x-95,z+20)/26)),
    murmur(rt,'lute-inganok',(x,z)=>.28*Math.max(0,1-Math.hypot(Math.abs(x)-16,z-139)/15)),
  ])
  const peal=reply.map(([kind,delay,gain])=>({sound:voice(kind,rt.events),delay,gain}))
  const off=rt.events.on('event',e=>{
    if(e.site!=='inganok'||e.name!=='bell') return
    const sim=window.dreamlands?.game?.sim
    if(sim?.frame!=='surface') return
    const [x,,z]=frameToLocal(rt.site,sim.position.toArray())
    if(Math.hypot(x,z)>302) return
    const near=1/(1+Math.hypot(x,z+102)/153)
    for(const {sound,delay,gain} of peal) {
      sound.hush()
      sound.play({gain:gain*near,delay})
    }
  })
  return ()=>{off();for(const {sound} of peal) sound.dispose();water();inn()}
}
