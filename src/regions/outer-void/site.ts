import type { SiteDef } from '../../core/site.ts'

export const site:SiteDef={
  id:'outer-void',scene:14,frame:'void',zone:'space',origin:[0,0,0],yaw:0,radius:4620,
  owns:{'outer-void':'shoal'},anchors:{shoal:{position:[0,0,0],landmark:'lurker'}},
  realm:{id:'carved',inks:[0x03050a,0x0c1219],paper:0x050713,shadowFloor:0},
  light:{name:'airless',sky:true,sun:false,time:{mode:'fixed',hour:0},
    direct:0,ambient:0x8089b0,horizon:0x050712,hazeDistance:9500},
  views:[
    {name:'leap-into-void',eye:[445,292,-27],target:[289,258,204],fov:61,
      reveal:{target:'lurker',minShare:.03}},
    {name:'blind-fingers',eye:[-932,91,-22],target:[-959,88,6],fov:52},
    {name:'above-the-shantak',eye:[0,-60,605],target:[-240,11,460],fov:60},
  ],
  must:[
    {evidence:'geometry',name:'lurker',text:'Shapeless things occlude the stars'},
    {evidence:'view',view:'blind-fingers',text:'A paw brushes the passing rail'},
    {evidence:'view',view:'leap-into-void',text:'No sea or earth remains beneath the ship'},
  ],
}
