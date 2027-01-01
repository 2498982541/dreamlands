import { relief, rim, view } from '../_kit-rim/plan.ts'
import { smooth } from '../../terrain/field.ts'

export const length=209.3728
export const path=(z:number)=>-31*smooth((z-54)/(length-99))
export const trace=(z:number)=>13+8*Math.sin((z+46)*.059)
export function hill(x:number,z:number) {
  const ditch=smooth((-z-39)/9)*smooth((z+116)/19)*smooth((7.8-Math.abs(x-trace(z)))/5.2)
  return path(z)-ditch*(2.8+3.5*smooth((-z-77)/15))-smooth((Math.abs(x)-26)/51)*15
}
export const site=rim('house-of-worm',165,'architecture-hall-dryStone',205,
  relief([-96,-384,96,195],35,'stone',(x,z,base)=>{
    const y=hill(x,z)
    return y+(base-y)*smooth((-z-128)/231)
  }),[
    view('last-ascent',[0,-2,77],[10,6,8]),
    view('track',[-53,57,-84],[11,-1,-16]),
    view('table',[12,2,32],[14,1,-21]),
    view('hundred',[-21,2.3,26],[8,5,2]),
  ])
