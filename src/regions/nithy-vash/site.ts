import { place,port,view,half,smooth } from '../_kit-middle/plan.ts'
export const pier=port('nithy-vash',16,47)
export const housesByWater=[
  [-22.6,0,half,1,1.28],[-23,12,half,2,1.03],[-22.8,25,half,2,1.14],[-23.3,38,half,2,1.1],
  [23,-1,-half,2,1.11],[23.6,11,-half,1,1.08],[22.8,24,-half,2,1.12],[23.1,38,-half,2,1.18],
] as const
export const site=place('nithy-vash',16,'winch-teak',108,[-128,-96,132,157],38,(x,z)=>{
  const r=Math.abs(x)
  const bluff=smooth((r-28)/14)*smooth((z+7)/26)*(18+6*Math.sin(x*.21+.11*z)+31*smooth((z-25)/24))
  const slip=smooth((z-16)/5)*smooth((r-4)/2.7)*smooth((12.68-r)/1.67)
  const shore=smooth((z-46)/13)*smooth((r-5)/3)
  return [pier.bank(x,z)+bluff-20*Math.max(slip,shore)*(1-smooth((z-73)/41)),r<5||z<0?'road':'stone']
},[view([0,pier.grade(78)+2,78],[0,6,21]),view([11,72,103],[0,1,25]),
  view([0,2,32],[-14,5,24]),view([-5,2,-8],[2,5.6,4])],pier.yaw)
