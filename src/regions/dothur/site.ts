import { clamp, place, view } from '../_kit-west/plan.ts'
import { worn, type Way } from '../../terrain/grain.ts'
export const basins=[[-12,19,11,0],[13,15,8,0],[0,-29,10,6],[-19,-30,6,6],[19,-64,9,12],[-6,-65,12,12]]
export const height=(_x:number,z:number)=>6*(clamp((-6-z)/12)+clamp((-40-z)/12))
// One way leads up through the terraces, a branch of it to the step of every basin.
const steps=basins.map(([x,z,r]):Way=>{
  const a=.2+Math.PI/Math.round(r*.96), at=(d:number)=>[x+d*Math.sin(a),z+d*Math.cos(a)] as const
  return [at(r),at(r+4)]
})
const ground=worn(basins.map(([x,z,r])=>[x,z,r-1]),
  [[[4,150],[-6,104],[3,74],[0,46],[0,5],[13,1],[13,-29],[9,-40],[8,-64]],[[13,-22],[-9,-20],[-12,-24]],[[8,-54],[4,-54]],...steps],1.7)
export const site=place('dothur',65,'oil-steps',120,38,height,ground,[
  view([1,2.4,47],[0,7,0],39),view([-58,70,53],[0,4,-21]),view([-6,1.96,18],[-16,2.52,13]),
],0,[-80,-122,80,86])
