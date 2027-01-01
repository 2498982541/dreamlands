import type { Vec3 } from '../../core/frames.ts'
import type { SiteRuntime } from '../../core/site.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { light, spectral, type Puff } from '../pnath/flames.ts'
import { outer, pitch, radius, turns } from '../../routes/sarkomand/well.ts'

// Rot and nitre shine on the wall of the well, a little above every third of a turn.
export async function glimmer(rt:SiteRuntime,far:readonly { at:Vec3; reach:number; power:number }[]=[]) {
  const upper=rt.site.frame==='surface', all=turns*3*(upper?1:2)
  const spots=Array.from({length:all},(_,i):Vec3=>{
    const a=Math.PI/2+i*Math.PI*2/3+.4,y=(upper?0:2*turns*pitch)-pitch*i/3+1.9
    return [-radius+(outer-.35)*Math.sin(a),y,(outer-.35)*Math.cos(a)]
  }).filter(([,y])=>upper ? y<-3 : y>7)
  const flames=await light(rt,{
    halo:[...spots.map((at):Puff=>({at,w:4.6,h:4.6,ink:[.34,.66,.48]})),...far.map(({at,reach}):Puff=>({at,w:reach*1.2,h:reach*.6,ink:[.14,.20,.19]}))],
    flame:spots.flatMap(([x,y,z])=>[0,1].map((k):Puff=>({at:[x,y-.35+.5*k,z+.3*k],w:.34,h:.62-.2*k,ink:spectral}))),
  })
  const lamps=kindle(rt.gpu,rt.site,[
    ...spots.map(([x,y,z])=>({at:[-radius+(x+radius)*.72,y+.5,z*.72] as Vec3,ink:0xb8efcb,power:2.1,reach:15,flicker:.4})),
    ...far.map(({at,reach,power})=>({at,ink:0xbccac8,power,reach})),
  ])
  return { lamps,flames,put() { lamps.put();flames.put() } }
}
