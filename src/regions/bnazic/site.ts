import { clamp,place,view } from '../_kit-west/plan.ts'

export function dunes(x:number,z:number) {
  let h=0
  for(const [a,b,r,s] of [[-52,-21,52,.7],[55,22,52,1],[49,-73,66,2],[-52,76,54,3],[-27,-94,41,.2],[99,-24,49,1]]) {
    const d=Math.hypot(x-a,z-b)/r, angle=Math.atan2(x-a,z-b)
    const edge=.78+.24*Math.cos(5*angle+s+1.8*d)
    h=Math.max(h,.51*r*(1-d/edge))
  }
  return h*clamp((Math.abs(x)-10)/14)
}
export const site=place('bnazic',50.5,'caravan',171,55,dunes,'sand',[
  view([14,2.8,26],[-1,2.1,-1],34),view([55,126,83],[0,1,-7],55),view([1.1,2,9],[.1,1.55,-2]),
])
