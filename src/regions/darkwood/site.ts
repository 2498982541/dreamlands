import { place,view,smooth } from '../_kit-middle/plan.ts'
export const bend=(z:number)=>5.13*Math.sin(z*.104)
export const trails=[
  Array.from({length:48},(_,i)=>{
    const z=71-i*3
    return [bend(z)+1.72,z]
  }),
  Array.from({length:36},(_,i)=>{
    const x=i*3.16-56.91
    return [x,1.9+Math.cos(x*.14)*2.19]
  }),
]
export const site=place('darkwood',23,'gate-ebony',96,[-141,-141,141,141],47,
  (x,z)=>[smooth((Math.hypot(x,z)-74)/18)*Math.sin(x*.11+z*.09)*2.53,'basalt',.91],
  [view([-3.6,2,53],[-2,6,22]),view([48,77,95],[0,8,0]),view([3.7,2,10],[2,.16,4]),
    view([.24,2,11],[-.18,4,-4])])
