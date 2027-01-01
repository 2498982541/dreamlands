import type { Vec3 } from '../../core/frames.ts'
import { place,pi,sides,smooth,view,mix,clamp } from '../_kit-middle/plan.ts'
export const spans=sides.map((k):Vec3[]=>[[.59,-.045,k*19],...Array.from({length:29},(_,i):Vec3=>{
  const u=i/28
  return [.59,.1-23*u-6*Math.sin(u*pi),k*(21+71*u)]
}),[.59,-23.05,94*k]])
export const site=place('yuth',64,'court-parchment',106,[-154,-169,154,169],53,(x,z,base)=>{
  const r=Math.hypot(x,z),a=Math.atan2(x,z)
  const side=smooth((Math.abs(x)-6)/14)
  const ledge=side*(1.89+1.92*Math.sin(7*a)+.95*Math.sin(12*a))
  const lip=Math.max(0,r-20.54-ledge)
  const top=Math.min(smooth(lip/9),.87*lip/56+smooth((lip-5)/6))
  const chute=smooth((x-23)/18)*smooth((31-Math.abs(z))/22)
  const spurs=side*(7*Math.cos(5*a)+11*Math.sin(.14*x+.043*z)+9*Math.sin(.13*z))
  const rim=mix(smooth((r-71+spurs)/16),clamp((r-45)/55),chute)
  const cliff=top*(-56+33*rim+side*(1-chute)*(7*Math.cos(z*.11)+5*Math.sin(.14*x+.09*z)))
  const edge=smooth((r+spurs*.31-105)/44)
  return [mix(cliff,base,edge),r<20?'stone':Math.abs(x)<3.4?'road':r+spurs>89?'meadow':'basalt']
},[view([.59,-21,97],[0,6,0]),view([-61,61,86],[0,-8,0]),view([1,2.12,7],[-2,.53,0]),view([1,2.12,-4],[-7,3,0])],Math.atan2(-848,384))
