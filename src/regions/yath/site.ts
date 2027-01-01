import type { SiteDef } from '../../core/site.ts'
import { origin, terrain } from './plan.ts'

export const site:SiteDef={
  id:'yath',scene:7,owns:{yath:'basin'},frame:'surface',zone:'ground',origin,yaw:0,radius:584,terrain,
  anchors:{basin:{position:[40,-31.0998,4],landmark:'yath'},orchard:{position:[-86,10.4976,-249]}},
  light:{name:'Wind on Yath',time:{mode:'clock'},sky:true,sun:true,direct:0xffe7c8,ambient:0x8999d5,horizon:0x91c2ec,hazeDistance:9500},
  matter:{headlands:'strata','littoral-':'granite',orchards:['plasterWarm','plain','oak','clayRoof','timber','clayRoof','oak']},
  climate:{damp:.83,moss:.61,dust:.13,soot:.12},
  realm:{id:'impasto',inks:[0xffefea,0xe6ecff,0xfffcf4],shadowFloor:.031,paper:0xffefd9},
  views:[
    {name:'far-shore',eye:[-167,12,-187],target:[187,7,185],fov:46},
    {name:'towards-baharna',eye:[242,9,191],target:[-251,26,-145],fov:40},
  ],
  must:[{evidence:'geometry',name:'yath',text:'亚斯湖'}],
}
