import type { Attach } from '../../core/site.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { light, type Puff } from '../pnath/flames.ts'
import { range } from '../pnath/distance.ts'

// Light has been shut into the salt since the lake died. It shows wherever a crystal is thin.
const lit:readonly [number,number,number,number][]=[[-52,116,-112,34],[47,118,-128,30],[-88,122,-30,46],[79,120,-52,42],[38,117,-6,36],[-44,118,28,38],[104,124,34,50],[-3,120,96,60]]
export const attach:Attach=async rt=>{
  range(rt.root,'scree',0,74)
  const ice:Puff['ink']=[.42,.56,.66], rose:Puff['ink']=[.70,.50,.42]
  const flames=await light(rt,{
    halo:[...lit.map(([x,y,z,r],i):Puff=>({at:[x,y+4,z],w:r*2.4,h:r*2.1,ink:i%3===1?rose:ice})),{at:[-10,150,190],w:620,h:260,ink:[.20,.26,.31]}],
    spore:lit.flatMap(([x,y,z,r])=>Array.from({length:6},(_,k):Puff=>({at:[x+r*.4*Math.sin(k*2.4),y-3,z+r*.4*Math.cos(k*2.4)],w:.05,h:14+k,ink:ice}))),
  })
  const lamps=kindle(rt.gpu,rt.site,[
    ...lit.map(([x,y,z,r],i)=>({at:[x*.86,y+9,z-5] as [number,number,number],ink:i%3===1?0xf2cbb4:0xc4dcec,power:3.0,reach:r*2.9,flicker:.1})),
    {at:[4,119,-196],ink:0xc9d6e0,power:1.8,reach:34},
    {at:[-40,330,60],ink:0xb6c6d6,power:2.0,reach:820},
  ])
  return ()=>{lamps.put();flames.put()}
}
