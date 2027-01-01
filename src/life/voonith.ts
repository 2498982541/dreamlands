import { MathUtils } from 'three'
import { voice } from '../audio/scene.ts'
import { beforePlants } from '../render/extensions/flora.ts'
import type { Resources } from '../render/resources.ts'

export function voonith(gpu:Resources) {
  const throat=voice('voonith')
  let heard=-1
  return beforePlants(gpu,f=>{
    if(f.frame!=='surface') return
    const t=f.uniforms.uTime.value/30, h=t%2880/120, note=Math.floor(t/63)
    if(h>5&&h<19 || heard===note || t%63>5) return
    const d=Math.hypot(f.eye[0]-1839.69,f.eye[2]-8770.93)
    if(d>268) return
    if(!throat.ready()) return
    heard=note
    throat.play({gain:1-MathUtils.smoothstep(d,42,270)})
  })
}
