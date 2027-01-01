import { relief, rim, sides, view } from '../_kit-rim/plan.ts'
import { mix, smooth } from '../../terrain/field.ts'
import { drift, worn } from '../../terrain/grain.ts'

const tombs=sides.flatMap(s=>[[12,-17],[12,-4],[6,13],[6,26],[6,-27],[19,-27],[25,12],[25,26]].map(([x,z])=>[s*(x+4),z,5] as const))
const ground=worn([[0,-9,7],...tombs],[[[0,-2],[0,46],[-5,70],[4,98],[-3,132]],
  ...sides.map(s=>[[s*20,-20],[s*21,3],[s*20,34],[0,38]] as const),[[-20,4],[20,4]]],2.1)
// Low mounds enclose the tombs. Beyond them begins the land as it is.
export const site=rim('zulan-thek',106,'tomb-porphyry',124,
  relief([-106,-94,106,94],24,ground,(x,z,base)=>{
    const r=Math.hypot(x,z)
    const mound=smooth((r-38)/20)*(1-smooth((r-60)/26))*(4.6*drift(x,z,19)+.6)
    return mix(0,base,smooth((r-46)/34))+mound*Math.min(1,Math.abs(x)/14)
  }),[
    view('funeral-road',[2,2.5,49],[0,8,0]),
    view('streets',[-46,58,49],[0,0,2]),
    view('evening',[3,2,10],[0,2,-1]),
    view('morning',[3,2,10],[0,2,-1]),
  ])
