import type { Vec3 } from '../../core/frames.ts'
import { at, Cut, ring, snow, stone } from './stone.ts'

// Split along a common bedding plane, then break the exposed end at a second angle.
export function crag(g:Cut,body:Cut,far:Cut,rng:()=>number,x:number,y:number,z:number,w:number,d:number,h:number,a:number) {
  body.map=g.map=far.map=at(x,y,z,a)
  const lean=(rng()-.5)*w,skew=.27+rng()*.63,fall=(rng()-.5)*.43
  const facet=ring(9,t=>[Math.sin(t)*(.74+rng()*.42),.12*rng(),Math.cos(t)*(.72+.38*rng())])
  const rows=[[-.28,1.2],[.11,1],[.53,.99],[.79,.87],[1,.61]].map(([level,r],k)=>
    facet.map(([u,v,q]):Vec3=>{
      const top=level+level**3*(v-.069-skew*.35*u+q*fall*.62)
      const f=k===4 ? .85+rng()*.2 : 1+.09*rng()
      return [top*lean+w*r*u*f,h*top,d*r*q*f]
    }))
  body.loft(rows,stone)
  for(let i=1;i<rows.length;i++) g.join(rows[i-1],rows[i],stone,.55+i*.094)
  g.cap(rows[4],snow,.86)
  if(h>5){
    const shape=(k:number)=>rows[k].filter((_,i)=>!(i%2))
    far.loft([shape(0),shape(3),shape(4)],stone,.76)
  }
}
