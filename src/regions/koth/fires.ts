import { Vector3 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import { route } from '../../routes/koth/route.ts'

// Embers at both jambs, then one heap after the other up the stair, each in sight of the last.
const door:readonly [number,number,number,number][]=[[-9.4,0,20.2,1.7],[9.4,0,20.2,1.7],[4.6,11.4,-7,.85],[4.6,25.4,-25.6,.85]]
export const braziers=[...door]
export const flightFires=():Vec3[]=>{
  const span=route.segments[0].spans.at(-1)!,p=new Vector3(),way=new Vector3()
  return Array.from({length:Math.floor((span.length-40)/34)},(_,i)=>{
    span.at(20+i*34,p,way)
    p.sub(span.a)
    return [4.3,33.35+p.y,-36+p.z]
  })
}
