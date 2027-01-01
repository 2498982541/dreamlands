import { place,view,sides,clamp } from '../_kit-west/plan.ts'
import { harbour } from '../_kit-west/coast.ts'

export const port=harbour('aphorat')
export const wharf=port.distance-65
export const rows=[[-74,14],[-42,7],[-8,0],[49,-7.875]]
export const golden=rows.flatMap(([z,y],j)=>[-32,-15,15,32].map((x,i)=>({
  x,y,z,a:0,type:[0,1,2,3][(i+j*2+1)%4],
})))
golden.push({x:0,y:14,z:-74,a:0,type:4})
export const stalls=sides.flatMap(s=>[-1,1].map(i=>[s*14,4.5*i+8.5]))
export function terrace(x:number,z:number) {
  const step=7*clamp((-z-17)/17)+7*clamp((-z-49)/17)-7.875*clamp((z-19)/18)
  return step-14*clamp((z-75)/38)-12*clamp((Math.abs(x)-44)/23)*clamp((z+21)/62)
}
export const site=place('aphorat',9,'garland',158,56,terrace,
  (x,z)=>Math.abs(x)<5&&z>0?'road':'sand',[
    view([0,-5.7,83],[0,6,-4],36),view([68,69,85],[0,3,-17],52),view([5.8,3.1,-12],[0,5.7,0],49),
  ])
