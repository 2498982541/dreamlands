import { MathUtils } from 'three'
import { random } from '../core/random.ts'
import { brink } from '../terrain/field.ts'
import type { Player } from './types.ts'

// Hollow thunder of the Great Cataract wherever the traveller approaches the western edge of the world.
export function cataract(ctx:BaseAudioContext,to:AudioNode) {
  const noise=ctx.createBuffer(1,96000,12000)
  const samples=noise.getChannelData(0), roll=random('hollow thunder')
  for(let i=0;i<samples.length;i++) samples[i]=roll()*2-1
  const source=ctx.createBufferSource()
  source.buffer=noise
  source.loop=true
  const boom=ctx.createBiquadFilter(), hiss=ctx.createGain(), bass=ctx.createGain()
  bass.gain.value=hiss.gain.value=0
  boom.frequency.value=93
  boom.Q.value=4
  source.connect(boom).connect(bass).connect(to)
  source.connect(hiss).connect(to)
  source.start()
  return {
    update(player:Player) {
      const [x,,z]=player.position, now=ctx.currentTime, d=x-brink(z)
      const strength=player.frame==='surface' ? (1-MathUtils.smoothstep(d,100,6540))*
        (1-MathUtils.smoothstep(-d,94,146)) : 0
      const pulse=1+.19*Math.sin(now*1.42)+.22*Math.sin(now*.79)*Math.cos(now*.52)
      bass.gain.setTargetAtTime(strength*pulse*(.43+.91*strength),now,.05)
      hiss.gain.setTargetAtTime(.14*strength*(1-MathUtils.smoothstep(d,45,1300)),now,.05)
    },
    dispose() {
      source.stop()
      bass.disconnect()
      hiss.disconnect()
    },
  }
}
