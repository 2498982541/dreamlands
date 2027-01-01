import type { Matrix4 } from 'three'
import type { City } from './stone.ts'
import type { Quarter } from './plan.ts'
import { kit } from './kit/index.ts'
import type { PartName } from './kit/parts.ts'
import { furniture, garlands } from './places.ts'

export function dress(c:City) {
  for(const { y,...parts } of furniture[c.id as Quarter])
    for(const [name,spots] of Object.entries(parts)) for(const [x,z,yaw=0] of spots) c.part(name as PartName,x,y,z,yaw)
  for(const [x,z,yaw,y] of garlands[c.id as Quarter] ?? []) {
    c.part('lamp-garland',x,y,z,yaw)
    // Across open ground the line hangs between two flagpoles.
    if(yaw) for(const s of [-1,1]) c.part('banner',x+.61,23,z+7.05*s)
  }
}

// The apron beside the steps belongs to the household. Nothing here reaches
// past the footprint, so the lanes stay as wide as the plots leave them.
const corner=['tub-tree','jars','sacks','casks','bench','tub-tree','crates'] as const
export function threshold({part}:City,name:PartName,at:Matrix4,yaw:number,rng:()=>number) {
  const [w,d]=kit[name].footprint, [,,front]=kit[name].sockets!.roof
  const apron=d/2-front-1
  const u=rng(), v=rng()
  function put(item:PartName,x:number,y:number,z:number) {
    const e=at.elements
    part(item,e[0]*x+e[8]*z+e[12],e[13]+y,e[2]*x+e[10]*z+e[14],yaw)
  }
  for(const [s,k] of [[-1,u],[1,v]]) {
    const item=corner[Math.floor(k*13)]
    if(!item) continue
    const [iw,id]=kit[item].footprint
    put(item,s*(w/2-iw/2-.1),0,d/2-apron+Math.max(id/2+.15,apron-id/2-.2))
  }
  if(name==='house-3' || name==='house-5') {
    const [x,y,z]=kit[name].sockets!.awning
    if(u<.6) put('awning-3',x,y,z-.45)
  }
}
