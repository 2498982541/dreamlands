import { lomar } from '../olathoe/plan.ts'
import { smooth } from '../../terrain/field.ts'

export const site=lomar('banof',306,'throat',[
  {name:'vapours',eye:[17,9,72],target:[0,13,-15],fov:62,reveal:{target:'throat',minShare:.02}},
  {name:'western-vale',eye:[42,148,148],target:[0,16,0],fov:54},
])
site.matter={throat:'strata',chasm:'strata','debris-':'granite'}
site.climate={damp:.47,snow:.68,moss:.05,dust:.12}
export const ford=(z:number)=>19*Math.sin(.021*z)
site.terrain={priority:14,bounds:[-198,-263,198,263],feather:59,
  sample(x,z,base){
    const d=Math.abs(x-ford(z))
    const y=Math.max(0,Math.abs(z)-12)*.09+Math.min(30,Math.max(0,d-13)*.55)
    return {height:y+(base-y)*smooth((d-29)/96),ground:'snow',wetness:.2,excluded:false}
  }}
