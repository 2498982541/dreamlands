import { voice } from '../../audio/scene.ts'
import { random } from '../../core/random.ts'
import type { SiteRuntime } from '../../core/site.ts'
import { hall } from './site.ts'

// By night something howls between the jaws, and is answered before it has done.
export function howling({events,site}:SiteRuntime) {
  const [x,,z]=site.origin, rand=random('between the jaws'), howl=voice('rock-howl',events,'ambience')
  let wait=0
  const off=events.on('tick',({seconds,clock})=>{
    const sim=window.dreamlands?.game?.sim
    if(!sim) return
    const p=sim.position,d=Math.hypot(p.x-x,p.z-z-64)
    const active=sim.frame==='surface' && d<468 && (clock.hour<5.8 || clock.hour>18.7)
    const inHall=p.y<hall+10 && p.z-z< -29
    howl.level(active?(1-d/468)*(inHall?.09:1):0,.59)
    if(!active || (wait-=seconds)>0 || !howl.ready()) return
    events.emit('event',{site:site.id,name:'howling'})
    howl.play({gain:.55,at:[x+87*(rand()-.5),54,z+9],reach:176})
    wait=2.5+1.8*rand()
  })
  return ()=>{ off(); howl.dispose() }
}
