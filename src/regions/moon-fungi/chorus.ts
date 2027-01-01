import { voice } from '../../audio/scene.ts'
import type { SiteRuntime } from '../../core/site.ts'
import { smooth } from '../../terrain/field.ts'
import { crest } from '../moon-city/plan.ts'

const cues=[[0,'silence'],[1.92,'ears'],[3.14,'chorus'],[5.71,'ranks'],[6.4,'earthrise']] as const
export function chorus({events,site}:SiteRuntime,age:{value:number}) {
  const signal=(name:string)=>events.emit('event',{site:site.id,name})
  const flute=voice('moon-flute',events),cats=voice('moon-cat',events)
  let pipe=0,muted=false,seen=Infinity
  function listen() {
    if(muted) window.dreamlands.ui!.audio.apply()
    muted=false
  }
  const off=events.on('tick',({seconds})=>{
    const game=window.dreamlands?.game
    if(!game) return
    const {frame,mode,position:p,journey}=game.sim
    if(frame!=='moon') {
      listen()
      age.value=-1
      seen=Infinity
      return
    }
    const d=Math.hypot(p.x-crest[0],p.z-crest[1])
    const was=age.value,came=seen
    seen=d
    if(was<0) {
      // A save made in mid-leap opens on the risen Earth without replaying the call.
      if(journey?.route.id==='cats' && journey.active) {
        age.value=18
        return
      }
      if(d<50 && came>62) {
        // Whoever is set down on the ridge instead of walking up finds the clan assembled.
        age.value=18
        return
      }
      if((mode==='walk'||mode==='run') && d<50) age.value=0
      else if(!journey && Math.hypot(p.x,p.z)<335 && (pipe-=seconds)<=0) {
        flute.play({gain:.5})
        signal('ivory-flute')
        pipe=10.7
      }
    } else {
      age.value+=seconds
      // Follow a little of the rising disc on the north-facing approach.
      if(d<54 && Math.cos(game.sim.yaw)>.68 && game.sim.pitch<.38) {
        const lift=(t:number)=>smooth((t-7)/7)*.38
        game.sim.pitch+=lift(age.value)-lift(was)
      }
    }
    for(const [at,name] of cues) if(was<at && age.value>=at) {
      signal(name)
      const audio=window.dreamlands.ui?.audio
      if(name==='silence' && audio) {
        muted=true
        for(const bus of [audio.mix.music,audio.mix.world]) bus.gain.setTargetAtTime(0,audio.ctx.currentTime,.096)
      }
      if(name==='chorus') {
        listen()
        for(let i=0;i<8;i++) cats.play({gain:.7,delay:i*.21,pan:.8*Math.sin(i*2.4)})
      }
    }
  })
  return ()=>{ off();listen();flute.dispose();cats.dispose() }
}
