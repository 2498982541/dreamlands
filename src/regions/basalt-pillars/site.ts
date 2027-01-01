import type { SiteDef } from '../../core/site.ts'
import { bed, origin, west } from './range.ts'

export const site:SiteDef={
  id:'basalt-pillars',scene:14,frame:'surface',zone:'ground',origin,yaw:0,radius:3640,
  owns:{'basalt-pillars':'channel'},
  anchors:{channel:{position:[0,bed,0],landmark:'colonnade'},cataract:{position:[west,0,0]}},
  realm:{id:'carved',inks:[0x68818e,0xb3c5cd,0xffe1bb],paper:0xc9ddeb,shadowFloor:.022},
  light:{name:'the western storm',sky:true,sun:false,time:{mode:'fixed',hour:21},
    direct:0xa5bdca,ambient:0x8796ae,horizon:0x3d505f,hazeDistance:5800},
  views:[
    {name:'great-cataract',eye:[west-88,48,-90],target:[west-5,-1,27],fov:51,
      reveal:{target:'world/brink',minShare:.02}},
    {name:'basalt-pillars',eye:[792,11,-40],target:[105,112,18],fov:63,
      reveal:{target:'colonnade',minShare:.014}},
    {name:'last-gap',eye:[-328,13,25],target:[-764,52,-6],fov:65},
    {name:'abyss',eye:[west-415,-185,358],target:[west-173,-380,-245],fov:68},
    {name:'from-clouds',eye:[west+1030,3630,-2130],target:[west+270,0,450],fov:67},
  ],
  must:[
    {evidence:'sound',name:'thunder',text:'The sound of falling waters precedes the pillars'},
    {evidence:'geometry',name:'colonnade',text:'The basalt prisms of the West'},
    {evidence:'view',view:'basalt-pillars',text:'Mist veils their summits'},
    {evidence:'sound',name:'singing',text:'A song from beyond the pillars'},
    {evidence:'view',view:'great-cataract',text:'The sea pours into planetary space'},
    {evidence:'view',view:'abyss',text:'Nothing underneath the cataract but stars'},
    {evidence:'sequence',events:['breaker','silence'],text:'The bow dips through spray into silence'},
  ],
}
