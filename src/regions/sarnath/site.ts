import type { SiteDef } from '../../core/site.ts'
import { basin, mnar, origin } from './plan.ts'

export const site:SiteDef={
  ...mnar,id:'sarnath',owns:{sarnath:'rushes'},origin,radius:164,terrain:basin,
  anchors:{
    rushes:{position:[0,0,0],landmark:'bokrug'},
    promontory:{position:[-91,-.16,96]},
  },
  views:[
    {name:'thousandth-feast',eye:[-91.4,1.92,96],target:[-131,-5.3,88],fov:60,reveal:{target:'feast',minShare:.01}},
    {name:'still-water',eye:[-90.1,1.97,96],target:[-131,-2,87],fov:60},
    {name:'bokrug',eye:[-4,2,-7],target:[-5.8,.83,1.8],fov:47},
    {name:'window',eye:[-88,2,96],target:[-130,-1.1,94],fov:23},
    {name:'caravan-end',eye:[-6,1.7,-23],target:[-4,.3,1],fov:57},
  ],
  must:[
    {text:'海绿色的波库鲁格石像',evidence:'geometry',name:'bokrug'},
    {text:'水蜥蜴',evidence:'geometry',name:'lizard'},
    {text:'十七座神殿与佐卡尔的琉璃穹顶',evidence:'view',view:'thousandth-feast'},
    {text:'只有水中尚有盛宴',evidence:'geometry',name:'feast'},
    {text:'赴宴者驻足仰视',evidence:'view',view:'window'},
    {text:'绿雾升起',evidence:'sequence',events:['gibbous','green-mist']},
  ],
}
