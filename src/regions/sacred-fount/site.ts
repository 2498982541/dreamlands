import { place,view,smooth } from '../_kit-middle/plan.ts'
export const site=place('sacred-fount',73,'basin-marble',81,[-115,-115,115,115],39,(x,z)=>{
  const r=Math.hypot(x,z)
  return [-6*smooth((r-34)/22)*smooth((Math.abs(x)-5)/13),r<34?'stone':Math.abs(x)<4?'road':'meadow']
},[view([1,2,66],[0,14,0]),view([56,67,64],[0,9,0]),view([1.4,2,13],[0,6.6,0]),
    view([8,2,-4],[0,2,0])])
