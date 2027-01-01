import { voice } from '../../audio/scene.ts'
import type { SiteRuntime } from '../../core/site.ts'

// Songs and laughter from the bowers, until the wind turns.
export function singing({events,site}:SiteRuntime) {
  const voices=voice('xura-voices',events)
  let pause=0
  return {
    step(strength:number,seconds:number) {
      voices.level(.8*strength,.21)
      if(strength<.03 || (pause-=seconds)>0 || !voices.ready()) return
      voices.play()
      events.emit('sound',{site:site.id,name:'voices'})
      pause=12.7
    },
    dispose:voices.dispose,
  }
}
