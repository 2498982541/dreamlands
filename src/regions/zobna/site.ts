import { relief, rim, view } from '../_kit-rim/plan.ts'
import { smooth } from '../../terrain/field.ts'
import { drift } from '../../terrain/grain.ts'

// Metres outside the hall under the hill. Its roof is level.
export const cut=(x:number,z:number)=>Math.max(Math.abs(x)-12,Math.abs(z+32)-26)
export const mantle=(x:number,z:number)=>
  smooth((Math.hypot(x,z)-38)/33)*smooth((cut(x,z)-2)/15)*(6.4*drift(x,z,31)+2.6*drift(x,z,11)+.7*drift(x,z,4)-.6)
export const glacier=(x:number,z:number)=>{
  const snow=mantle(x,z)
  return snow-(11.75+snow)*smooth((1.4-cut(x,z))/3.2)
}
export const site=rim('zobna',294,'architecture-shaft-ice',147,
  relief([-122,-143,122,120],40,'snow',glacier),[
    view('drift',[2,2.5,38],[0,6,-20],57),
    view('buried',[-46,65,64],[0,1,-18],60),
    view('descent',[1,2,-3],[0,-9,-30]),
    view('supper',[-3,-8,-33],[1,-9,-48]),
  ])