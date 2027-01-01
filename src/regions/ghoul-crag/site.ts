import { smooth } from '../../terrain/field.ts'
import { below, brink, crag, dim, patch } from '../pnath/plan.ts'

export const site=below('ghoul-crag',crag,410,'burrows',dim,[
  {name:'stolen-stones',eye:[.15,2.1,32],target:[3,1.6,-17],fov:60},
  {name:'crag',eye:[17,-17,brink+38],target:[0,-4,brink],fov:58},
  {name:'burrow',eye:[6,1.9,8],target:[0,2,-13],fov:54},
],630)
site.terrain=patch(site,[-244,-276,350,210],95,(x,z,h)=>{
  const edge=brink+smooth(Math.abs(x)/32)*(9*Math.sin(x*.092)+5*Math.sin(x*.27))
  const y=-2896*smooth((z-edge)/11)
  return y+(h-y)*smooth((Math.abs(x)-163)/110)
})
site.matter={'':'granite',hound:'plain',reach:'plain',hock:'plain','rungs-ash':'oak','rope-':'canvas','slate-headstones':'trim','salem-slate-1':'granite','salem-slate-2':['strata',.35]}
site.climate={damp:.55,moss:.35,dust:.35,soot:.6}
site.must=[
  {evidence:'geometry',name:'slate-headstones',text:'Slate monuments taken from the waking world'},
  {evidence:'geometry',name:'burrows',text:'The open entrances of the earth-ghouls'},
  {evidence:'sound',name:'meeping',text:'A meeping and glibbering among the stones'},
]
