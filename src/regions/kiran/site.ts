import type { SiteDef } from '../../core/site.ts'
import { mix, smooth } from '../../terrain/field.ts'
import { summer,land } from '../_kit-oukranos/plan.ts'

const area=summer('kiran',112,'pinnacle-jasper',38.25)
function ground(x:number,z:number,h:number) {
  const edge=Math.max(Math.abs(x)-41,-z-33,z-32)
  const bed=Math.max(Math.abs(x)-11,-z-15,z-52)
  const hill=mix(48,h,smooth(edge/28))
  const terrace=Math.max(Math.abs(x)-42,-z+26,z-59)
  const base=mix(36,hill,smooth(terrace/17))
  const shelf=mix(36,base,smooth(bed/7))
  return mix(38.25,shelf,smooth(Math.max(Math.abs(x)-6,-z-4,z-10)/2.3))
}

export const site:SiteDef={
  ...area,yaw:Math.PI-.21,
  terrain:land([-99,-85,99,85],18,ground,(x,z)=>Math.abs(x)<39&&Math.abs(z)<32?'stone':'meadow'),
  anchors:{...area.anchors,'shrine-entry':{position:[0,48.15,19]},'shrine-exit':{position:[0,48.15,14]}},
  views:[
    {name:'jasper-temple',eye:[-31,43.5,124],target:[0,73,6],fov:39,reveal:{target:'pinnacle-jasper',minShare:.006}},
    {name:'under-the-seven',eye:[-8,49.95,29],target:[1,55,8],fov:62},
    {name:'hidden-stream',eye:[7.4,40.4,-11.7],target:[0,39.1,-8.2],fov:61},
  ],
  must:[
    {text:'七座尖塔',evidence:'count',names:['pinnacle-jasper'],count:7},
    {text:'流入内殿的暗渠',evidence:'geometry',name:'channel-water'},
    {text:'神殿里的夜歌',evidence:'sound',name:'song'},
  ],
}
