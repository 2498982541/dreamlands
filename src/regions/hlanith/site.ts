import type { SiteDef } from '../../core/site.ts'
import { mix,smooth,clamp } from '../../terrain/field.ts'
import { harbour } from '../_kit-west/coast.ts'
import { summer,land } from '../_kit-oukranos/plan.ts'

const quay=harbour('hlanith')
const area=summer('hlanith',168,'gate-granite',8)
function ground(x:number,z:number,h:number) {
  const edge=Math.max(Math.abs(x)-60,-z-50,z-126)
  const street=8-7*clamp((z-68)/32)
  const slope=mix(street,h,smooth(edge/25))
  const pier=Math.max(Math.abs(x)-53,104-z,z-158)
  return mix(Math.min(h,.76),slope,smooth(pier/6))
}
export const site:SiteDef={
  ...area,yaw:quay.yaw,matter:{...area.matter,'street-':'cobbles'},
  terrain:land([-123,-107,123,182],19,ground,(x,z)=>Math.abs(x)<50+4*Math.sin(z*.19)+3*Math.sin(z*.47+x*.1)&&z> -41&&z<96+3*Math.sin(x*.23)?'stone':'meadow'),
  anchors:{...area.anchors,'oak-wharf':{position:[0,1.15,quay.distance-18]}},
  views:[
    {name:'oak-wharf',eye:[26,4,186],target:[-6,13,55],fov:38},
    {name:'gables',eye:[2,10,46],target:[-5,14,8],fov:55},
  ],
  must:[{text:'花岗岩城墙',evidence:'geometry',name:'gate-granite'},{text:'橡木码头',evidence:'geometry',name:'wharf-oak'}],
}
