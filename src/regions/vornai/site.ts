import { relief, rim, view } from '../_kit-rim/plan.ts'
import { length, path } from '../house-of-worm/site.ts'
import { smooth } from '../../terrain/field.ts'

// The last straight section of the Kaar road reaches the village from below the escarpment.
export const kaar=(x:number)=>x*30/71-.992
const grade=(x:number,z:number)=>-112*smooth(((x*71+(z+.992)*30)/Math.hypot(71,30)-44)/252)
export const site=rim('vornai',134,'architecture-cottages-timber',153,
  relief([-102,-123,391,228],41,'stone',(x,z,base)=>{
    const h=31+path(length+z)
    const town=h-4*smooth((Math.abs(x)-39)/19)-7*smooth((z-39)/29)
    const ledge=town+(base-town)*smooth((Math.max(x,z)-62)/44)
    const road=smooth((49-Math.abs(z-kaar(x)))/37)*smooth((x-28)/12)*smooth((349-x)/57)
    return ledge+(grade(x,z)-ledge)*road
  }),[
    view('road',[1,2,41],[1,7,-13]),
    view('uphill',[58,65,54],[0,1,-16],60),
    view('ropes',[1,2,6],[-9,4,-6]),
  ])

export const cottages=[
  [-32,-24,9,9],[-13,-21,12,11],[10,-21,13,9],[29,-24,10,12],
  [-30,-5,11,9],[-10,-2,12,9],[17.5,-6,11,10],[31,-3,9,10],
  [-21,19,13,12],[12,21,12,12],[31,29,10,9],
]
