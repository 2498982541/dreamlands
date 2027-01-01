import { relief, rim, view, origin } from '../_kit-rim/plan.ts'
import berths from '../../../content/world/harbours.json' with { type:'json' }
import { smooth } from '../../terrain/field.ts'

const [x,,z]=origin('lelag-leng',0)
const [dockX,dockZ]=berths['lelag-leng']
export const berth=Math.hypot(dockX-x,dockZ-z)
const yaw=Math.atan2(dockX-x,dockZ-z)
export const deck=(z:number)=>z<=berth-183?111:(berth-7-z)*109.85/176+1.15
export const stores=(s:number,i:number)=>s<0?-[11,15,22,29][i]:10+i%2*2
export const pass=(z:number)=>.593+.5380065853*z
export const incline=(x:number,z:number)=>382*smooth(((.538*(.593-x)-z)/Math.hypot(1,.538)-68)/780)
export const site=rim('lelag-leng',112,'architecture-jaw-bone',346,
  relief([-540,-902,114,330],44,'basalt',(x,z,base)=>{
    const land=-1.25*smooth((z-29)/19)
    const slope=Math.min(-1.25,deck(z)-114)-smooth((Math.abs(x)-5)/51)*11-5*smooth((z-214)/22)
    const h=land+(slope-land)*smooth((z-64)/23)
    const town=h+(base-h)*smooth((Math.max(Math.abs(x),-z)-50)/25)
    // The surveyed road descends through a notch in the cliff above the upper stores.
    const road=smooth((72-Math.abs(x-pass(z)))/55)*smooth((-z-28)/16)*smooth((803+z)/51)
    return town+(incline(x,z)-town)*road
  }),[
    view('ships',[12,-109,berth+19],[0,-105,berth-20],64),
    view('precipice',[-112,66,276],[0,-36,127],62),
    view('customs',[11,-108,berth-6],[11,-110,berth-14]),
    view('upper',[1,2,29],[0,5,-6]),
  ],yaw)

export const markets=[[11,1.15-112,berth-14],[-13,1.15-112,berth-17],[5.13,0,-6],[-5.57,0,11]]
