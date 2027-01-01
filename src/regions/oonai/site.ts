import { tau,place,view,clamp } from '../_kit-west/plan.ts'

export const houses=Array.from({length:11},(_,j)=>{
  const a=(j+1)*tau/12,r=27+2*Math.cos(5*a)
  return {x:Math.sin(a)*r,z:Math.cos(a)*r,y:0,a:a+Math.PI,type:j===5?4:[0,1,0,2][j%4]}
})
export function bowl(x:number,z:number) {
  const r=Math.hypot(x,z)
  return 20*clamp((r-36)/44)+11*clamp((r-54)/32)*clamp((Math.abs(x)-5)/21)*(1+Math.sin(3*Math.atan2(x,z)))
}
export const site=place('oonai',93,'dancing',130,46,bowl,
  (x,z)=>Math.hypot(x,z)<33?'stone':'meadow',[
    view([4,27.5,82],[0,1,0],38),view([-25,58,49],[0,1,0],53),view([.5,1.94,15.7],[0,2.73,-9]),view([9,1.78,14],[12,1,19]),
  ])
