import type { SiteDef } from '../../core/site.ts'
import { at } from '../_kit-west/plan.ts'
import { night } from '../_kit-onyx/palette.ts'

export const site:SiteDef={
  id:'urg',scene:18,owns:{},frame:'surface',zone:'ground',origin:at('urg',54),yaw:0,radius:148,...night,
  terrain:{bounds:[-99,-10,87,110],priority:21,feather:14,sample(x,z){
    const h=Math.max(0,z-61)
    return {height:-.26-.208*h,ground:Math.abs(x+.143*z)<5?'road':'basalt',wetness:.16,excluded:false}
  }},
  anchors:{urg:{position:[0,0,0],landmark:'urg-town'}},
  views:[
    {name:'domes',eye:[-11,-.4,74],target:[0,7,13],fov:57,reveal:{target:'urg-town',minShare:.006}},
    {name:'tavern',eye:[0,2.23,29],target:[-19,3.1,29],fov:61},
    {name:'quarry-road',eye:[0,2.08,23],target:[0,5,-13],fov:62},
  ],
  must:[
    {evidence:'view',text:'Small domes at the fork in the caravan road',view:'domes'},
    {evidence:'geometry',text:'Domed caravan court',name:'urg-town'},
    {evidence:'geometry',text:'Low tavern of the quarrymen',name:'urg-tavern'},
  ],
}
