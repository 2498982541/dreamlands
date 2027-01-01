import type { SiteDef } from '../../core/site.ts'
import { summer, coast, bank } from '../_kit-coast/plan.ts'
import { level, threshold, end } from './plan.ts'

const {origin,yaw,berth}=coast('thalarion',.3435,.8707)
export const site:SiteDef={
  ...summer('thalarion',445),origin,yaw,owns:{thalarion:'great-street'},
  realm:{id:'sublime',inks:[0xf9f7ff,0xfff4ed,0xebeeff],paper:0x928686,shadowFloor:.048},
  light:{name:'Pall',time:{mode:'clock'},sky:true,sun:true,ambient:0xababbd,direct:0xe2ddd5,
    horizon:0x8a8998,hazeDistance:680},
  terrain:bank([-402,-410,402,368],118,level,()=>'stone'),
  anchors:{
    'great-street':{position:[0,31,0],landmark:'high-bridge'},
    'akariel-entry':{position:[0,1.14,threshold+4]},
    'akariel-exit':{position:[0,1.14,threshold-19]},
    pier:{position:[0,1.15,berth-4.2]},
    end:{position:[0,31.14,end]},
  },
  views:[
    {name:'grey-walls',eye:[31,7,336],target:[-3,48,threshold],fov:54,reveal:{target:'akariel',minShare:.002}},
    {name:'carven-gate',eye:[2,3.8,245],target:[-2,27,threshold],fov:66},
    {name:'street-of-bones',eye:[3,3.05,170],target:[-2,14,116],fov:54},
    {name:'under-the-bridges',eye:[-6,33.2,17],target:[0,44,-13],fov:59},
  ],
  must:[
    {text:'灰墙和看不到顶的尖塔',evidence:'view',view:'grey-walls'},
    {text:'敞开的雕门阿卡里尔',evidence:'geometry',name:'akariel'},
    {text:'未埋的白骨',evidence:'geometry',name:'bones'},
    {text:'长街尽头梦醒',evidence:'sequence',events:['end-of-street']},
  ],
}
