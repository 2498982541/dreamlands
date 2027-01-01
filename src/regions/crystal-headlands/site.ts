import { mapToFrame, relativeTo } from '../../core/coordinates.ts'
import type { SiteDef } from '../../core/site.ts'
import { sea, summer } from '../_kit-coast/plan.ts'
import { smooth, mix } from '../../terrain/field.ts'

export const cape=relativeTo(mapToFrame('surface',.216,.8776,8),sea)
export function reef(x:number,z:number) {
  const r=Math.hypot((Math.abs(x)-208)/98,(z-133)/120)
  const swell=.16*Math.sin(x*.069+z*.028)+.07*Math.sin(z*.115)
  const spit=42-Math.abs(x-192-22*Math.sin(z*.021))*.57-Math.max(0,z-46)*.57
  return Math.max(-22,spit,Math.min(42,(1-r+swell)*67))
}
export const site:SiteDef={
  ...summer('crystal-headlands',404),origin:sea,owns:{'crystal-headlands':'crystal'},
  anchors:{crystal:{position:cape,landmark:'quartz'}},
  terrain:{
    bounds:[-495,-540,484,530],feather:121,priority:14,
    sample(x,z,h) {
      const headland=reef(x,z)
      const cut=smooth((z+40)/96)
      const height=Math.max(mix(h,Math.min(h,-16),cut),headland)
      return {height,ground:height<.5?'silt':'stone',wetness:.38,excluded:false}
    },
  },
  views:[
    {name:'full-moon',eye:[0,8,333],target:[0,81,134],fov:58},
    {name:'crystal-water',eye:[-34,4.8,225],target:[-171,54,139],fov:58},
  ],
  must:[{text:'两座水晶海岬',evidence:'geometry',name:'quartz'}],
}
