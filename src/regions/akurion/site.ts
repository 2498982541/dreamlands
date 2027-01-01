import type { SiteDef } from '../../core/site.ts'
import { mnar, rock } from '../sarnath/plan.ts'

// The map pin is on the east lip of the rock, where the ford comes ashore.
export const face=-31

export const site:SiteDef={
  ...mnar,id:'akurion',origin:rock,radius:89,
  owns:{akurion:'rock'},anchors:{rock:{position:[0,0,0],landmark:'grey-rock'}},
  views:[
    {name:'akurion',eye:[15,-2,-89],target:[-30,12,0],fov:54},
    {name:'from-the-water',eye:[49,-1,42],target:[-30,11,0],fov:53},
  ],
  must:[{text:'湖中的灰岩',evidence:'geometry',name:'grey-rock'}],
}
