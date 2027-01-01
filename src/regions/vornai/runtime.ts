import { live } from '../_kit-rim/live.ts'
import { every, struck } from '../../audio/scene.ts'
import { smooth } from '../../terrain/field.ts'
import { smoke } from '../_kit-ulthar/smoke.ts'
import { cottages } from './site.ts'

export const attach=live([
  {kind:'gardener',action:'stand',path:[[-13,0,-19]],yaw:.47},
  {kind:'woman-with-jar',action:'walk',path:[[4,0,2],[-16,0,2],[-16,0,5],[4,0,5]]},
  {kind:'cat-grey',action:'watch',path:[[-8,0,.6]]},
  {kind:'yak',action:'stand',path:[[23,0,-15]],yaw:-1.36},
],async rt=>{
  const ring=struck(rt,'body-bell',({x,z,t})=>[[2,698],[2.42,784],[4.38,932],[4.73,698],[11.28,622]].map(([at,hz])=>
    ({beat:every(t,21,at),rate:hz/293.7,gain:.7*smooth(1-Math.hypot(x,z)/95)})))
  const off=await smoke(rt,cottages.flatMap(([x,z,w,d],i)=>
    i%2?[]:[[x-w*.26,7.33+i%3*.26+i*5%4*.76,z-d*.72]]))
  return ()=>{off();ring()}
})
