import { clamp,place,view } from '../_kit-west/plan.ts'

export function headland(x:number,z:number) {
  const edge=29+.067*z+6*Math.cos(z*.095)
  const sea=clamp(Math.max((Math.abs(x)-edge)/19,(-z-73)/16))
  const coast=clamp((x+123+.63*Math.min(z+24,0))/66)*clamp((125-z+.55*x)/57)
  const cut=Math.min(clamp((4.21-Math.abs(x))*.94),clamp((z+66)*.9))
  return -26*sea*coast-4.5*clamp((-z-42)/10)*cut
}
export const site=place('zais',18,'seventh',308,68,headland,
  (x,z)=>Math.abs(x)<4||z< -56?'stone':'meadow',[
    view([-29,2.28,13],[0,14,2],71),view([-133,82,-82],[0,5,0],49),view([0,1.8,-42],[0,-2.4,-58],50),
  ])
site.terrain!.bounds=[-178,-216,313,218]
site.matter={'cliff-':'granite'}
