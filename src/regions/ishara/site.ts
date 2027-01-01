import { relief, rim, view } from '../_kit-rim/plan.ts'
import { mix, smooth } from '../../terrain/field.ts'
import { drift } from '../../terrain/grain.ts'

// Metres outside the frozen water. The shore has points and inlets.
export function shore(x:number,z:number) {
  const u=x+26,a=Math.atan2(z,u)
  const r=1+.09*Math.sin(2*a+.6)+.07*Math.sin(3*a+2)+.05*Math.sin(5*a+1.1)
  return (Math.hypot(u/54,z/43)/r-1)*46+5*(drift(x,z,13)-.5)+2.2*(drift(x,z,4.6)-.5)
}
export function ground(x:number,z:number) {
  const bank=shore(x,z)
  // Snow has drifted over the rim of the ice, on the side the wind comes from more than on the other.
  const drifts=1.5*smooth((bank+1)/4)*(1-smooth((bank-5)/11))*smooth(2*drift(x,z,9)-.5)*(1+.4*Math.sin(x*.05+z*.07))
  return -14*smooth((-bank-1.5)/9)*smooth((-x-6)/10)+drifts+smooth((bank-6)/26)*(4.4*drift(x,z,21)+1.5*drift(x,z,7))
}
// How deep the snow lies: whole at the shore, in patches and in the lee further up.
export function snowed(x:number,z:number) {
  const bank=shore(x,z),n=.5*drift(x,z,16)+.32*drift(x,z,5.4)+.18*drift(x,z,2)
  // Thin on the frozen bank at the head of the lane, swept from the landing.
  if(bank<-1 && x>-7) return Math.abs(z)<3.5 && x<4.5?-.1:.05+.1*n
  return n-.27-.36*smooth((bank-7)/66)-.8*smooth((-bank-1)/2)
}
function land(x:number,z:number) {
  const n=.6*drift(x+60,z,14)+.4*drift(x,z+60,4)
  return shore(x,z)<2?'snow':n>.56?'basalt':'stone'
}
export const site=rim('ishara',54,'ice-snow',150,
  relief([-142,-117,140,117],47,land,(x,z,base)=>{
    const bank=shore(x,z)
    return mix(ground(x,z),base+1.6*drift(x,z,17),smooth((bank-34)/34))
  }),[
    view('winter-basin',[17,2.3,6],[-30,7,0],51),
    view('pack',[-78,58,52],[-27,3,0]),
    view('other-fleet',[-24,2.1,2],[-37,-5,-3],61),
  ])
