import type { Attach } from '../../core/site.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { light, type Puff } from '../pnath/flames.ts'
import { range } from '../pnath/distance.ts'

// The surf shines where it breaks: at the feet of the arch and round the stacks behind it.
const surf:readonly [number,number,number,number][]=[[-168,113,40,60],[176,113,34,64],[-96,113,-116,46],[92,113,-140,52],[-20,113,-236,70],[-210,113,-150,60],[214,113,-170,60],[-14,113,268,22],[20,113,276,20]]
export const attach:Attach=async rt=>{
  range(rt.root,'scree',0,74)
  const foam:Puff['ink']=[.24,.62,.72]
  const flames=await light(rt,{
    halo:[...surf.map(([x,y,z,r]):Puff=>({at:[x,y+5,z],w:r*3.4,h:r*1.5,ink:[.15,.40,.47]})),
      // Somewhere beyond the arch the water itself is bright.
      {at:[-30,150,-560],w:900,h:330,ink:[.10,.24,.30]},{at:[10,128,-420],w:420,h:120,ink:[.22,.48,.55]}],
    spore:surf.flatMap(([x,y,z,r])=>Array.from({length:7},(_,k):Puff=>({at:[x+r*.5*Math.sin(k*2.4),y,z+r*.5*Math.cos(k*2.4)],w:.07,h:9+2*k,ink:foam}))),
  })
  const lamps=kindle(rt.gpu,rt.site,[
    ...surf.map(([x,y,z,r])=>({at:[x*.9,y+.22*r,z+.3*r] as [number,number,number],ink:0x8fdcea,power:3.4,reach:r*3,flicker:.25})),
    {at:[-30,190,-470],ink:0x8cc4d4,power:4.2,reach:760},
    {at:[-150,330,420],ink:0xaebfd0,power:1.6,reach:900},
  ])
  return ()=>{lamps.put();flames.put()}
}
