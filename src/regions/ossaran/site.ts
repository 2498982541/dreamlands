import { drift,worn } from '../../terrain/grain.ts'
import { view,place } from '../_kit-west/plan.ts'

export const posts=[[0,-3],[93,67],[-111,-46],[48,-128],[-56,119]]
// The herds keep the grass short round the posts and wear their paths from one to the next.
const ground=worn(posts.map(([x,z])=>[x,z,2.4]),posts.slice(1).map(([x,z],i)=>[[0,-3],[x*.5+9*Math.cos(i*2),z*.5+9*Math.sin(i*2)],[x,z],[x*1.7,z*1.6]] as const),.8)
export const site=place('ossaran',55.625,'horse-post',196,47,(x,z)=>
  .13*Math.max(0,Math.hypot(x,z)-128+38*drift(x,z,61))*(1+.73*Math.sin(.063*x+.029*z)),ground,[
  view([9,2.58,31],[-2,3,-3],37),view([2,190,48],[0,1,0],52),view([3,1.96,6],[0,4.7,-3]),
])
