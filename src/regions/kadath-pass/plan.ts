import { mapToFrame } from '../../core/coordinates.ts'
import type { Fire } from '../../render/extensions/fires.ts'
import { smooth } from '../kadath/stone.ts'

export const origin=mapToFrame('surface',.58,.1092,829.875)
export const axis=(z:number)=>7*Math.sin(z/31)-3*Math.sin(z/13)
export const width=(z:number)=>7.5+2.4*Math.sin(z/9+1)
// The col: a level lane worn into the ridge, a little higher in the middle.
export function floor(x:number,z:number,h:number) {
  const side=Math.abs(x-axis(z))-width(z), along=Math.abs(z)-62
  const lane=.9-.0011*z*z+.18*Math.sin(x*.7)*Math.sin(z*.6)+.13*Math.sin(x*1.9+z)
  const weight=(1-smooth(0,26,side))*(1-smooth(0,40,along))
  return h+(lane-h)*weight
}
// Peaks with three horns: x, z, half their breadth, and the way they face.
export const horned:readonly (readonly [x:number,z:number,k:number,yaw:number])[]=[[-54,-116,66,.35],[64,-92,46,-.5],[-60,106,56,-.3],[62,112,60,.4]]
// Metres over the lane at which the snow streams.
export const drifts=[.12,.45,1.05]
// What the snow of the lane gives back of moon and stars, stronger where it opens to the north.
export const glimmer:readonly Fire[]=[74,48,22,-4,-30,-56,-84].map((z,i)=>({at:[axis(z)+(i%2 ? 2.4 : -2.4),z<-70 ? 5 : 3.4,z],ink:0xbccbf0,power:2.3+.35*i,reach:30}))
