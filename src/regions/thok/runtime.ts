import { MathUtils } from 'three'
import type { Attach } from '../../core/site.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { beforePlants } from '../../render/extensions/flora.ts'
import { light, type Puff } from '../pnath/flames.ts'
import { fires } from './plan.ts'

export const attach:Attach=async rt=>{
  const {root,site}=rt
  const pale:Puff['ink']=[.36,.72,1.05]
  const flames=await light(rt,{
    flame:fires.flatMap(({at:[x,y,z],r},i)=>[0,1,2].map((k):Puff=>({at:[x+(k-1)*r*.10,y-20*k,z+(i%2?1:-1)*k*r*.05],w:r*(.20+.05*k),h:r*(.42-.09*k),ink:pale}))),
    // The air behind a ridge shines faintly, so that the next one stands black before it.
    halo:fires.flatMap(({at:[x,y,z],r},i):Puff[]=>[
      {at:[x,y+.1*r,z],w:r*1.7,h:r*1.7,ink:[.22,.45,.68]},
      ...i%3?[]:[{at:[x,y-500,z-150],w:3100,h:2300,ink:[.020,.038,.062]} as Puff]]),
  })
  const bed=kindle(rt.gpu,site,[
    ...fires.map(({at:[x,y,z],r})=>({at:[x,y+.15*r,z] as [number,number,number],ink:0x9cc8ff,power:2.6,reach:7*r+420,flicker:.6})),
    // All the fires beyond the last ridge together.
    {at:[-3900,700,2300],ink:0x86aee6,power:3.4,reach:9000},
  ])
  const off=beforePlants(rt.gpu,({frame,eye,scene})=>{
    if(frame!=='underworld') return
    const sim=window.dreamlands?.game?.sim
    const carried=sim?.journey?.route.id==='night-gaunts'
    // No firmament hangs over the abyss.
    if(carried) scene.getObjectByName('firmament')!.visible=false
    const d=Math.hypot(eye[0]-site.origin[0],eye[2]-site.origin[2])
    // The field carries the watershed at plateau height. The tall ribs
    // belong to the upper dark and disappear below the cloud of bone dust.
    root.visible=!sim || (carried?eye[1]>-2250 && eye[1]<3980:d<1750 && eye[1]>500)
    bed.level=root.visible ? carried ? (1-MathUtils.smoothstep(eye[1],3480,3980))*MathUtils.smoothstep(eye[1],-2250,-1500) : 1 : 0
  })
  return ()=>{off();bed.put();flames.put()}
}
