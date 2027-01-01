import { mapToFrame } from '../../core/coordinates.ts'
import type { SiteDef } from '../../core/site.ts'

// Everything that falls into the caves of Ngranek comes to rest here, under an unseen opening.
export const site: SiteDef = {
  id:'ngranek-rubble', scene:7, owns:{'ngranek-rubble':'heap'}, frame:'underworld', zone:'ground',
  origin:mapToFrame('underworld',.5988,.8074,156.648625), yaw:0, radius:150,
  matter:{heap:'ash','fallen-':'basalt','far-heap':'ash'},
  climate:{soot:.18,dust:.63,moss:0,damp:.16},
  realm:{id:'carved', inks:[0x8f97ab,0xbac6d6,0xc7d8ff], paper:0x7d8798, shadowFloor:.22},
  light:{name:'Below the opening', time:{mode:'fixed',hour:9}, sky:false, sun:true,
    direct:0xbfd0ea, ambient:0x8ea1c0, horizon:0x1c2533, hazeDistance:1500},
  anchors:{heap:{position:[0,0,0],landmark:'heap'}},
  views:[
    {name:'heap',eye:[46,14,52],target:[-4,15,-6],fov:58},
    {name:'opening',eye:[21,4.6,25],target:[-8,27,-7],fov:70},
  ],
  must:[
    {evidence:'geometry',name:'heap',text:'Lava fallen from Ngranek'},
    {evidence:'geometry',name:'dust',text:'Dust trickles from an opening nobody sees'},
  ],
}
