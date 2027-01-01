import type { SiteDef } from '../../core/site.ts'
import { berth, harbour, light, patch, realm } from './plan.ts'

export const site:SiteDef={
  id:'moon-city',scene:15,frame:'moon',zone:'ground',origin:harbour,yaw:0,radius:347,light,realm,
  owns:{'moon-city':'landing'},
  anchors:{
    landing:{position:[0,0,0],landmark:'quay'},
    'black-galley-exit':{position:berth},'cats-entry':{position:[0,0,0]},
    square:{position:[-60,0,0]},gate:{position:[-60,0,-110]},
  },
  terrain:{bounds:[-410,-580,1040,340],priority:15,feather:107,sample:(x,z)=>patch(x,z,12)},
  views:[
    {name:'leaning-towers',eye:[138,13,69],target:[-65,39,-15],fov:48,reveal:{target:'towers',minShare:.006}},
    {name:'landing',eye:[3,2.2,-7],target:[-50,11,0],fov:58},
    {name:'procession',eye:[-60,2.1,12],target:[-60,7,-44],fov:60},
    {name:'wharf',eye:[32,2.1,-53],target:[-34,14,-57],fov:57},
  ],
  must:[
    {evidence:'geometry',name:'towers',text:'Blind grey towers leaning over black doorways'},
    {evidence:'view',view:'leaning-towers',text:'Thick towers seen from the oily sea'},
    {evidence:'geometry',name:'beast',text:'Eyeless, breathing, with vibrating tentacles'},
    {evidence:'geometry',name:'bearers',text:'The turbaned almost-human torch bearers'},
    {evidence:'view',view:'procession',text:'Only red fires light the tiled streets'},
    {evidence:'sound',name:'ivory-flute',text:'The moon-beasts have no voices'},
  ],
}
