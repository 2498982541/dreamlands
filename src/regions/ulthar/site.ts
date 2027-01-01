import type { SiteDef } from '../../core/site.ts'
import { terrain, town } from './plan.ts'

export const site:SiteDef={
  id:'ulthar', scene:3, frame:'surface', zone:'ground', ...town, radius:178, terrain,
  owns:{ulthar:'market-cross'},
  anchors:{
    'market-cross':{position:[20,.17,3],landmark:'market-cross'},
    'cobbled-street':{position:[0,.17,24]},
    'skai-road':{position:[132,-22,109]},
    'inn-balcony':{position:[-21.4,13.9,53]},
    'temple-door':{position:[-53,23.6,37]},
    'river-yard':{position:[80,-5.7,-58]},
    'bridge-middle':{position:[0,1,-104]},
  },
  matter:{crag:'granite',sheaves:'thatch'}, climate:{damp:.6,moss:.6,dust:.3,soot:.4},
  realm:{id:'impasto',inks:[0xfffbf6,0xfff1de,0xf4f3ff],paper:0xffefcf,shadowFloor:.06},
  light:{
    name:'Skai', time:{mode:'clock'}, sky:true, sun:true,
    direct:0xffecd0, ambient:0xa9b4dc, horizon:0xc9e0ee, hazeDistance:3800,
  },
  views:[
    {name:'inn-balcony-dusk',eye:[-20.6,15.6,53],target:[40,-3,26],fov:62,reveal:{target:'shell-0/0',minShare:.025,hours:[16,20]}},
    {name:'bridge',eye:[31,-3,-160],target:[-4,4,-60],fov:55},
    {name:'high-street',eye:[1.5,2,-44],target:[-1,2.4,0],fov:60},
    {name:'market',eye:[1,3,20],target:[22,3,0],fov:62},
    {name:'temple-hill',eye:[-26,8,29],target:[-52,30,38],fov:60},
    {name:'roofs',eye:[-46,44,20],target:[40,-4,30],fov:55},
    {name:'river-yard',eye:[73,-3.4,-50],target:[94,-3,-64],fov:55},
    {name:'gate',eye:[-3,-9.5,142],target:[-4,-4,90],fov:60},
  ],
  must:[],
}
