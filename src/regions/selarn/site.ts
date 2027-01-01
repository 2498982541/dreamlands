import type { SiteDef } from '../../core/site.ts'
import { at } from '../_kit-west/plan.ts'
import { night } from '../_kit-onyx/palette.ts'

export const site:SiteDef={
  id:'selarn',scene:18,owns:{selarn:'selarn'},frame:'surface',zone:'ground',origin:at('selarn',79),yaw:0,radius:160,...night,
  terrain:{bounds:[-104,-91,104,88],priority:17,feather:22,sample(_x,z){
    return {height:-.25,ground:Math.abs(z)<5?'road':'basalt',wetness:.09,excluded:false}
  }},
  anchors:{selarn:{position:[0,0,0],landmark:'selarn-dome'}},
  views:[
    {name:'caravan-town',eye:[76,2,0],target:[0,6,-4],fov:58,reveal:{target:'selarn-dome',minShare:.006}},
    {name:'mine-yard',eye:[-39,2.2,0],target:[4,5,6],fov:61},
    {name:'west-road',eye:[18,2,0],target:[-55,4,0],fov:61},
  ],
  must:[
    {evidence:'view',text:'A caravan town on the western road',view:'caravan-town'},
    {evidence:'geometry',text:'Dome over the weighing yard',name:'selarn-dome'},
    {evidence:'geometry',text:'Shelter for the drovers',name:'selarn-tavern'},
  ],
}
