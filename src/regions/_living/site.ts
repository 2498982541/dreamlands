import type { SiteDef } from '../../core/site.ts'

export const site:SiteDef={
  id:'_living',scene:null,owns:{},anchors:{},frame:'surface',zone:'ground',origin:[0,0,0],yaw:0,radius:145,
  realm:{id:'impasto',inks:[0xffffff,0xfff8e3,0xfffafe],paper:0xffecd2,shadowFloor:.06},
  light:{name:'The eighth hour',time:{mode:'fixed',hour:9.25},sky:true,sun:true,
    direct:0xffefba,ambient:0x92a3e0,horizon:0x9dcfff,hazeDistance:214},
  views:[
    {name:'Magnolia walk',eye:[0,1.08,7.5],target:[-.45,1.58,-1.3],fov:54},
    {name:'The same hour',eye:[35,1.19,5],target:[35,1.02,-.5],fov:35},
    {name:'Procession',eye:[35,6,10],target:[35,.5,-12],fov:54},
    {name:'The tunnel',eye:[95,1.28,5],target:[95,2,-10],fov:64},
    {name:'Caravan',eye:[-31,1.04,6.5],target:[-31,1,-1],fov:38},
  ],must:[],
}
