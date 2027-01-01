import { place,view,half,smooth } from '../_kit-middle/plan.ts'

export const town=[
  [-26,20,.13,2],[-15,20,0,1,1.12,1.25],[-10,5,half,2,1.23,1],
  [-20,-9,half,2,1,1.3],[-17,-24,.07,1,1.42,1],[-4,-25,0,3,.98,1.13],
  [9,-23,-.08,2,1.4,1.18],[18,-8,-half,1,1.19,1],[18,5,-half,2,1.22,1.11],
  [8,19,0,2,.87,1.06],[19,20,.11,1,1.25,1.14],[31,19,-.12,2],
] as const
export const site=place('thorabon',4,'tavern-oak',79,[-143,-123,151,211],55,(x,z)=>{
  const wharf=39+Math.max(0,Math.abs(x)-42)*.52
  const distance=Math.hypot(x,z)
  const hill=smooth((distance-48)/32)*smooth((52-z)/21)
  return [-11*smooth((z-wharf)/16)+hill*(7.43+4.6*Math.sin(.12*x+.064*z)),
    z>46?'silt':distance<51||Math.abs(x)<5?'stone':'meadow']
},[view([33,2,34],[-7,6,19]),view([-67,53,91],[0,5,9]),view([-1,2,-3],[.38,2.46,-7.69]),
   view([0,2,28],[22,8,36])])
