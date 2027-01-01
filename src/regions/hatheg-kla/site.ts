import type { SiteDef } from '../../core/site.ts'
import { high, inks, origin, relief, roadPoint } from './plan.ts'

export const site:SiteDef={
  id:'hatheg-kla',scene:4,owns:{'hatheg-kla':'summit'},origin,yaw:0,frame:'surface',zone:'ground',
  radius:994,realm:{...inks,id:'sublime',shadowFloor:.15},light:high,
  terrain:{bounds:[-740,-740,740,875],priority:16,feather:35,sample:relief},
  anchors:{
    summit:{position:[0,940,0],landmark:'fifty-cubits'},
    base:{position:roadPoint(1246)},camp:{position:roadPoint(1924)},
    'convex-cliff':{position:roadPoint(2160)},mooring:{position:[-19,940,-12]},
  },
  views:[
    {name:'aureole',eye:[889,84,1145],target:[0,529,0],fov:47},
    {name:'memories',eye:[6,942.6,11],target:[-15,953,-40],fov:58,reveal:{target:'cloud-ship',minShare:.003,veil:true,hours:[0,24]}},
    {name:'riven',eye:[0,973,1],target:[0,940,0],fov:42},
    {name:'chimneys',eye:[-152,593,387],target:[-208,655,312],fov:60},
  ],
  must:[
    {text:'寂静荒野中的孤峰',evidence:'view',view:'aureole'},
    {text:'终年不散的峰雾',evidence:'geometry',name:'aureole'},
    {text:'五十腕尺的凿痕',evidence:'geometry',name:'fifty-cubits'},
    {text:'月光下的云船',evidence:'geometry',name:'cloud-ship'},
    {text:'雾里起舞的影子',evidence:'view',view:'memories'},
  ],
}
