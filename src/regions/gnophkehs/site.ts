import { lomar } from '../olathoe/plan.ts'
import { smooth } from '../../terrain/field.ts'

export const site=lomar('gnophkehs',364,'ice-sheet',[
  {name:'gnophkehs',eye:[5,2.4,14],target:[-3,3,0],fov:57},
  {name:'rift',eye:[-68,74,126],target:[-2,11,-20],fov:58},
])
site.climate={damp:0,moss:0,dust:0,snow:.85,soot:0}
site.terrain={priority:14,bounds:[-380,-301,380,301],feather:51,
  sample(x,z,base){
    const r=Math.hypot(x,z)
    const y=smooth((r-26)/56)*(3*Math.sin(.075*x)+4*Math.sin(.04*z-.014*x))
    return {height:y+(base-y)*smooth((r-130)/145),ground:'snow',wetness:0,excluded:false}
  }}
