import { relief, rim, view } from '../_kit-rim/plan.ts'
import { smooth } from '../../terrain/field.ts'

export function shore(x:number,z:number) {
  const a=Math.atan2(x,z)
  const r=Math.hypot(x*(x>0?.6:1),z)*(1+.087*Math.sin(6*a)+.1*Math.sin(7*a))
  const island=-126*smooth((r-18)/137)
  const descent=-Math.min(126,.45*Math.max(0,x-10))
  return island+(descent-island)*smooth((25-Math.abs(z))/19)*smooth((x-4)/6)
}
export const site=rim('mhor',108,'way-flagstones',475,
  relief([-486,-650,1096,650],41,'stone',(x,z,base)=>{
    const inlet=Math.hypot(x/(x>0?745:329),z/438)+.066*Math.sin(.018*x+.011*z)+.042*Math.cos(.036*z)
    const y=shore(x,z)
    return y+(base-y)*smooth((inlet-.91)/.39)
  }),[
    view('last-paving',[214,-89,1],[268,-108,0]),
    view('tongue',[249,44,137],[155,-60,0]),
    view('going-on',[245,-103,1],[270,-109,0]),
    view('headland',[-14,2,2],[8,4,0]),
  ])
