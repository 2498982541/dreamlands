import { place,view } from '../_kit-west/plan.ts'
export const site=place('liranian',30.5,'clay',149,49,(x,z)=>{
  const r=Math.hypot(x,z)
  return Math.max(0,r-68)*(.26+.17*Math.sin(Math.atan2(z,x)*7))
},(x,z)=>Math.hypot(x,z)<59?'road':'sand',[
  view([0,4.2,82],[0,4,5],45),view([48,105,75],[0,0,0],59),view([-11,2.08,12],[-6,.49,6],52),
])
