import type { Attach } from '../../core/site.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { surroundings } from '../../routes/sarkomand/surroundings.ts'
import { glimmer } from '../sarkomand/glimmer.ts'

export const attach:Attach=async rt=>{
  // Outside, a grey light without a source stands over the abyss and shows the way on.
  const {put}=await glimmer(rt,[{at:[34,64,-330],reach:560,power:3.4},{at:[-70,120,-120],reach:420,power:1.6},{at:[-9,5.5,-17.4],reach:26,power:1.7},{at:[9.6,4.6,-27],reach:26,power:1.7}])
  const release=surroundings(rt)
  const [x,y,z]=rt.site.origin
  const stop=beforePlants(rt.gpu,({frame,eye,uniforms:u})=>{
    if(frame==='underworld' && Math.hypot(eye[0]-x,eye[2]-z)<300 && Math.abs(eye[1]-y)<400) u.uHorizon.value.setHex(0)
  })
  return ()=>{stop();release();put()}
}
