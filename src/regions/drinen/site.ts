import { half,place,view,smooth } from '../_kit-middle/plan.ts'

export const banks=[
  [-14,31,half,1,1.75,1.02],[-17,9,half,1,2.21,1.2],[-18,-16,half+.08,1,2.23,1.12],[-15,-38,half,1,1.61,1.14],
  [33,36,-half+.14,1,1.75,1],[35,13,-half,1,2.21,1.26],[34,-11,-half-.1,1,1.71,1.05],[28,-35,-half,1,2.41,1.11],
] as const
export const stream=(z:number)=>12.7+2.9*Math.sin(z*.081+.52)
// At both ends the channel closes to a trickle.
export const narrow=(z:number)=>1+3.2*smooth((Math.abs(z)-46)/26)
export const site=place('drinen',24,'pipes-reed',94,[-90,-119,137,115],38,(x,z)=>{
  const dist=Math.hypot((x-stream(z))*narrow(z),Math.max(0,Math.abs(z)-68)*.8)
  return [-1.07*smooth((7.6-dist)/3.2),dist<8?'silt':Math.abs(x)<3?'road':'meadow',smooth((11-dist)/6)]
},[view([-1,2,55],[4,4,-9]),view([62,63,81],[7,1,0]),view([2,2,1],[17,3.7,0]),
  view([-6,2,15],[-15,5,8])],1.03)
