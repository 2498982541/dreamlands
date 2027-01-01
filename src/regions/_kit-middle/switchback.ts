import type { Vec3 } from '../../core/frames.ts'
import { trail } from '../hatheg-kla/plan.ts'
import { mix } from './plan.ts'

// Both arms of a hairpin must give the same elevation over the bilinear footprint of the turn.
export function switchback(points:Vec3[],width:number) {
  const road:Vec3[]=[]
  for(const [i,p] of points.entries()) {
    const [x,y,z]=p
    const edge=([a,,b]:Vec3):Vec3=>{
      const f=Math.min(.23,6/Math.hypot(x-a,z-b))
      return [mix(x,a,f),y,mix(z,b,f)]
    }
    if(i&&i<points.length-1) road.push(edge(points[i-1]),p,edge(points[i+1]))
    else road.push(p)
  }
  return trail(road,width)
}
