import type { Vec3 } from '../../core/frames.ts'

export const rift=(z:number)=>15*Math.sin(z*.032)
// Where one thinks to have seen something: place, bearing, size.
export const seen:readonly {at:Vec3;yaw:number;size:number}[]=[
  {at:[-3.6,0,-6.5],yaw:1.12,size:1.12},
  {at:[-15,0,-52],yaw:1.5,size:1.3},
]
