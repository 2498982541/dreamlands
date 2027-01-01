import type { Vec3 } from '../../core/frames.ts'
import { switchback } from '../_kit-middle/switchback.ts'
import { mix,smooth,place,view } from '../_kit-middle/plan.ts'
export const way:Vec3[]=[[-106,-212,152],[-29,-180,172],[58,-134,143],[-57,-89,104],[28,-52,86],
  [0,-44,71],[0,-44,57],[0,-44,47]]
const path=switchback(way,20)
export function bed(x:number,z:number,b:number) {
  const r=Math.hypot(x,z),a=Math.atan2(x,z),t=path(x,z)
  const ridge=-Math.max(0,r-12)*(1.29+.14*Math.cos(9*a)+.17*Math.cos(4*a))
  const face=mix(b,ridge,smooth((202-r)/84))
  const mesa=mix(face,t.height,smooth((19-t.d)/13))
  return mix(mesa,-44,smooth((29-Math.hypot(x,z-54))/10))
}
export const site=place('mt-dlareth',416,'forge-lava',134,[-201,-183,170,224],29,
  (x,z,b)=>[bed(x,z,b),path(x,z).d<2.11?'road':'stone'],
  [view([0,-42,71],[0,-35,49]),view([121,68,183],[0,-33,31]),view([-2,-42,57],[2,-41,45]),view([28,-50,86],[-5,-20,42])])
