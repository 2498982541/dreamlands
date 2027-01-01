import type { SiteDef } from '../../core/site.ts'
import { below, bones, ivory, foot, patch, vale } from './plan.ts'

const floor=below('pnath',vale,190,'bone-floor',ivory,[
  {name:'bone-floor',eye:[.3,2.12,5],target:[2,.7,-10],fov:62},
  {name:'refuse',eye:[-2,1.79,-24],target:[6,2,-30],fov:58},
  {name:'rope',eye:[1.1,2,foot+5],target:[0,5,foot],fov:65},
],126)
export const site:SiteDef={
  ...floor,
  matter:{'':'bone','bone-floor':['skullGravel',.8],'rungs-ash':'oak','rope-hemp':'canvas'},climate:{damp:.35,dust:.45,soot:.55},
  anchors:{...floor.anchors,'bone-floor':{position:[0,0,0]},ladder:{position:[0,0,foot]}},
  terrain:patch(floor,[-84,-100,84,72],22,(x,z)=>bones(x,z)*Math.min(1,Math.max(0,Math.abs(x-30)-2)*.22),'gravel'),
  must:[
    {evidence:'geometry',name:'bone-floor',text:'Skulls, rib cages and the long bones of giants'},
    {evidence:'sequence',events:['heave','rustle','touch'],text:'Something burrows towards the listener'},
    {evidence:'absence',name:'bhole',text:'No one has ever seen a bhole'},
    {evidence:'geometry',name:'rope-hemp',text:'A rope ladder let down out of the dark'},
  ],
}
