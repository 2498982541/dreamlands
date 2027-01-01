import type { Vec3 } from '../../core/frames.ts'
import { mix, rough, smooth } from '../sunset-city/plan.ts'

// The valley runs from the north to the wall. The gate looks at the visitor from z=0.
export const origin:Vec3=[-4560,110,1752]
export const gate={half:.85,spring:1.75,deep:6}
export const middle=(z:number)=>19*Math.sin((z+8)/52)*smooth(-(z+16)/60)
export const wide=(z:number)=>15+11*smooth(-(z+30)/90)+5*Math.sin(z/23)
export function floor(x:number,z:number) {
  const d=Math.abs(x-middle(z))
  const bed=-.9*smooth(-(z+12)/50)-3.4*smooth(-(z+120)/110)+.35*rough(x,z,19)*smooth((-z-9)/14)
  const side=smooth((d-wide(z))/46), rim=27+9*rough(x,z,43)
  // Close to the wall the ground is trodden level by nobody knows whom.
  const near=smooth(1-Math.hypot(x,Math.max(0,-z-4))/9)
  return mix(bed+rim*side+1.6*rough(x+9,z,13)*side*(1-side)*3,z>-13?-.02:bed,near)
}
export const spots=(()=>{
  const list:[number,number,number][]=[]
  for(let i=0;i<46;i++) {
    const z=-26-i*4.6,s=i%2?1:-1,k=.55+.75*Math.abs(Math.sin(i*2.7))
    list.push([middle(z)+s*(wide(z)*k+(i%5===0?-3:1.5)),z+2*Math.sin(i*5.1),1+.55*Math.abs(Math.sin(i*1.9))])
  }
  return list
})()
