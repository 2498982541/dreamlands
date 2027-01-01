import type { SiteDef } from '../../core/site.ts'
import { inks, sun } from '../hatheg-kla/plan.ts'
import { ascent, origin, spring, valley } from './plan.ts'

export const site:SiteDef={
  id:'mt-lerion',scene:3,owns:{'mt-lerion':'crest'},origin,yaw:0,frame:'surface',zone:'ground',
  radius:424,realm:inks,light:{...sun,name:'Dawn winds',horizon:0xc2dddf},
  matter:{'wind-eye':'strata'},
  terrain:{bounds:[-403,-300,304,300],priority:16,feather:28,sample:spring},
  anchors:{crest:{position:[0,507,0],landmark:'wind-eye'},springs:{position:[-44,461,20.48]},skai:{position:ascent[0]},valley:{position:valley[0]}},
  views:[
    {name:'sighs',eye:[-11,498,26],target:[-8,508,0],fov:61},
    {name:'source',eye:[-48,465,31],target:[-44,464,20],fov:50},
    {name:'wind',eye:[12,509,6],target:[-6,512,-2],fov:52},
  ],
  must:[{text:'斯凯河源',evidence:'geometry',name:'springs'},{text:'拂晓的风',evidence:'view',view:'wind'}],
}
