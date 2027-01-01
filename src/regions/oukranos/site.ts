import type { SiteDef } from '../../core/site.ts'
import { mix,smooth } from '../../terrain/field.ts'
import { summer,land } from '../_kit-oukranos/plan.ts'

const area=summer('oukranos',186,'bridge-limestone',65.5)
function ground(x:number,z:number,h:number) {
  const bar=mix(65.5,h,smooth((Math.hypot(x,z)-8)/9))
  const reach=mix(65.5,61,smooth(x/146))
  const track=Math.abs(z+x*.2)
  const east=Math.max(127-x,track-6,x-157)
  const south=Math.max(32-z,Math.abs(x)-7,z-39)
  return mix(reach,bar,smooth(Math.min(east,south)/15))
}
export const site:SiteDef={
  ...area,terrain:land([-50,-86,208,75],18,ground,()=> 'meadow'),
  anchors:{...area.anchors,'river-garden':{position:[0,65.6,0]}},
  views:[
    {name:'garden',eye:[43,67,37],target:[33,65,-18],fov:57},
    {name:'bridge',eye:[0,67.4,26],target:[45,68,-12],fov:54},
  ],
  must:[{text:'花丛与石桥',evidence:'view',view:'garden'}],
}
