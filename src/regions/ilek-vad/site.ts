import type { SiteDef } from '../../core/site.ts'
import { bridge, court, fork, incline, land, pier, port, realm, twilight } from './plan.ts'

export const site:SiteDef={
  id:'ilek-vad',scene:12,frame:'surface',zone:'ground',radius:640,...port,realm,light:twilight,terrain:land,
  owns:{'ilek-vad':'court'},
  anchors:{
    court:{position:court,landmark:'turrets'},
    pier:{position:[0,1.15,4.2]}, fork:{position:[0,incline(fork),fork]},
    'hall-entry':{position:[0,incline(171),171]},'hall-exit':{position:[0,220,337]},
    balcony:{position:[-90,incline(244),244]}, throne:{position:[-95,223.8,224]},
    'land-gate':{position:[0,226,515]}, steps:{position:[-51,pier,25]},
    spur:{position:[-132,bridge(-132),25]},
  },
  views:[
    {name:'glass-cliffs',eye:[-503,39,-208],target:[-58,146,179],fov:38,reveal:{target:'glass-cliffs',minShare:.012}},
    {name:'cleft',eye:[-1,19,29],target:[0,134,201],fov:65},
    {name:'inner-sea',eye:[-26,incline(244)+2,245],target:[-134,171,233],fov:60},
    {name:'empty-seat',eye:[-91,224.2,236],target:[-95,225.2,222],fov:47},
    {name:'town',eye:[0,228,529],target:[-9,243,415],fov:58},
    {name:'rim',eye:[-126,224.1,267],target:[-16,248,282],fov:57},
    {name:'dusk',eye:[-126,23,26],target:[-56,119,205],fov:68},
  ],
  must:[
    {text:'中空的玻璃悬崖，崖体内透出灯火',evidence:'geometry',name:'glass-cliffs'},
    {text:'悬崖之巅的塔城',evidence:'geometry',name:'turrets'},
    {text:'空着的蛋白石王座俯瞰暮色中的海',evidence:'view',view:'empty-seat'},
    {text:'穿过崖心的长廊',evidence:'view',view:'inner-sea'},
  ],
}
