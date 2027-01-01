import { effect, light, live, watch } from '../_kit-middle/live.ts'
import { murmur } from '../../audio/scene.ts'

export const attach=live([],async rt=>{
  const drops=await effect(rt,'tears',light(1.43,`
    float phase=floor(p.y);
    p.y+=mod(phase-uTime*.31,13.)-phase;
  `,.67))
  const off=watch(rt,(x,y,z)=>{drops.visible=Math.hypot(x,y+17,z-44)<87})
  const stop=await murmur(rt,'river',(x,z)=>.6*Math.max(0,1-Math.hypot(x,z-44)/15))
  return ()=>{ off(); drops.removeFromParent(); stop() }
})
