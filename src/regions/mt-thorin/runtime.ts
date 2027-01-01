import { MathUtils } from 'three'
import { beforePlants } from '../../render/extensions/flora.ts'
import { reach } from '../hatheg-kla/display.ts'
import { cliffs } from '../_kit-rock/cliff.ts'
import { live } from '../_kit-west/live.ts'

export const attach=live([{kind:'priest',action:'stand',path:[[2.5,0,4]],yaw:-2.51}],async rt=>{
  const stone=await cliffs(rt,'escarpment',8), [x,,z]=rt.site.origin
  reach(rt,{'low-guard':170})
  // The dark lands begin at its foot. The pale rock throws the light of the open west into
  // its own shadow, so that the way stays to be seen under the storm.
  const off=beforePlants(rt.gpu,({eye,frame,uniforms:u})=>{
    if(frame!=='surface') return
    const k=1-MathUtils.smoothstep(Math.hypot(eye[0]-x,eye[2]-z),255,430)
    if(!k) return
    const day=u.uDay.value.x
    const more=k*day
    u.uAmbient.value.r*=1+3.6*more
    u.uAmbient.value.g*=1+3*more
    u.uAmbient.value.b*=1+2*more
    u.uDirect.value.multiplyScalar(1+.35*more)
  })
  return ()=>{off();stone()}
})
