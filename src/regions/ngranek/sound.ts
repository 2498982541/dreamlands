import type { SiteRuntime } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { smooth } from '../../terrain/field.ts'

// The wind grows with every metre of the climb. Before the face it falls to a breath,
// and while the last light leaves the stone nothing at all is heard, until they come.
export function wind({events,root,site}: SiteRuntime) {
  let gone=() => {}, body: {level: GainNode; tone: BiquadFilterNode} | undefined, still=false
  const off=events.on('tick',({clock,seconds}) => {
    const ui=window.dreamlands?.ui, game=window.dreamlands?.game
    if (!ui || !game || !seconds) return
    const {ctx,mix}=ui.audio, {sim}=game, now=ctx.currentTime
    if (!body) {
      const noise=ctx.createBuffer(1,144000,24000), samples=noise.getChannelData(0), rng=random('wind of Ngranek')
      for (let i=0; i<samples.length; i++) samples[i]=rng()*2-1
      const source=ctx.createBufferSource(), tone=ctx.createBiquadFilter(), level=ctx.createGain()
      source.buffer=noise
      source.loop=true
      tone.type='bandpass'
      tone.Q.value=1.3
      level.gain.value=0
      source.connect(tone).connect(level).connect(mix.motion)
      source.start()
      body={tone,level}
      gone=() => { source.stop(); level.disconnect() }
    }
    const p=sim.position, d=Math.hypot(p.x-site.origin[0],p.y-site.origin[1],p.z-site.origin[2])
    const there=sim.frame===site.frame && root.parent!.position.length()<site.radius
    const high=smooth((p.y-site.origin[1]+440)/430), t=clock.hours*120
    const last=smooth((clock.hour-17.72)/.14)*smooth((18.42-clock.hour)/.12)
    const face=smooth((95-d)/60), gust=.62+.25*Math.sin(t*.19)+.13*Math.sin(t*.53+1)
    body.tone.frequency.setTargetAtTime(170+330*high*gust,now,.4)
    body.level.gain.setTargetAtTime(there ? .11*high*gust*(1-.72*face)*(1-last*smooth((260-d)/80)) : 0,now,.5)
    // In that minute the rest of the world holds its breath too.
    const hush=there && last>.5 && d<120
    if (hush!==still) {
      still=hush
      const c=sim.settings.controls!
      mix.world.gain.setTargetAtTime(hush ? 0 : c.ambience/100,now,.9)
      mix.music.gain.setTargetAtTime(hush ? 0 : c.music/100,now,.9)
    }
  })
  return () => { off(); gone() }
}
