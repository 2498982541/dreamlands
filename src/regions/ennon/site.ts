import { clamp,place,view,sides } from '../_kit-west/plan.ts'
import { harbour } from '../_kit-west/coast.ts'

export const port=harbour('ennon')
export const landing=port.distance-45
export const pods=sides.flatMap(s=>[-29,-14,0,14,29].map((z,i)=>({
  x:s*17,y:8,z,a:-s*Math.PI/2,type:i===2 && s===1?4:i%3,
})))
export function island(x:number,z:number,base:number) {
  const h= -37.25*clamp((z-82)/169)-Math.max(0,z-landing-2)*.36
  const r=Math.hypot(x,z), foot=1-clamp((r-84)/37)
  const avenue=1-clamp((Math.abs(x)-9)/26)
  const w=Math.max(foot,z>0?avenue:0)
  return base*(1-w)+w*h
}
export const site=place('ennon',43,'great-root',517,35,island,
  (x,z)=>Math.abs(x)<4&&z>72?'road':'meadow',[
    view([3,-3.5,119],[0,47,-3],58),view([-123,131,117],[0,47,0],54),view([1.2,10.3,26],[0,20,-5],64),
  ],port.yaw)
site.terrain!.bounds=[-126,-126,126,508]
site.matter={'house-':['plasterWarm','shingles','oak','trim','oakBark'],'great-root':['plasterWarm','shingles','oak','trim',['oakBark',2.6]],fall:'plain'}
