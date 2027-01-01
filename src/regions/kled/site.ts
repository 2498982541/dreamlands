import type { SiteDef } from '../../core/site.ts'
import { mix,smooth } from '../../terrain/field.ts'
import { summer,land,distance,type Point } from '../_kit-oukranos/plan.ts'

export const trail:Point[]=[[0,17],[0,33],[9,46],[26,49],[39,62],[41,86],[30,103],[32,126],[56,161],[72,208]]
const area=summer('kled',206,'hall-ivory',18.125)
function ground(x:number,z:number,h:number) {
  const edge=Math.max(Math.abs(x)-46,-z-28,z-39)
  const hill=mix(15.5,h,smooth(edge/43))
  const jungle=mix(hill,15.5-11.5*smooth((z-47)/103),smooth((19-distance(trail,x,z))/14))
  return mix(18.125,jungle,smooth((Math.hypot(x,z)-10)/7))
}
export const site:SiteDef={
  ...area,terrain:land([-158,-136,162,207],25,ground,(x,z)=>Math.hypot(x,z)<18||distance(trail,x,z)<3.6?'road':'meadow'),
  anchors:{...area.anchors,'jungle-bank':{position:[41,8,105]},
    'palace-entry':{position:[0,18.2,15]},'palace-exit':{position:[0,18.2,9]}},
  views:[
    {name:'ivory',eye:[10,17.4,41],target:[-5,22,13],fov:51},
    {name:'the-turn',eye:[33,16,57],target:[0,18,31],fov:55},
    {name:'the-threshold',eye:[2,20,15],target:[-1,20,-5],fov:61},
  ],
  must:[
    {text:'无损的象牙廊柱',evidence:'geometry',name:'column-ivory'},
    {text:'半开的殿门',evidence:'view',view:'the-threshold'},
  ],
}
