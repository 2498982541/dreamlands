import type { SiteDef } from '../../core/site.ts'
import { axis, floor, origin, width } from './plan.ts'

export const site:SiteDef={
  id:'kadath-pass',scene:null,owns:{'kadath-pass':'col'},frame:'surface',zone:'ground',origin,yaw:0,radius:190,
  realm:{id:'carved',inks:[0x6c7080,0xa9adba,0xf4f2f6],paper:0xb9bcff,shadowFloor:.012},
  look:'print',
  matter:{crags:'strata',flank:'strata','fall-':'granite'},
  climate:{snow:.55,dust:0,moss:0},
  light:{name:'Before the night',time:{mode:'fixed',hour:23},sky:true,sun:false,
    direct:0,ambient:0x454b5e,horizon:0x12141e,hazeDistance:7000},
  anchors:{col:{position:[0,0,0],landmark:'crags'}},
  terrain:{bounds:[-60,-110,60,110],priority:23,feather:14,
    sample:(x,z,h)=>({height:floor(x,z,h),ground:Math.abs(x-axis(z))<width(z)*.6 && Math.abs(z)<84 ? 'snow' : 'basalt',wetness:0,excluded:false})},
  views:[
    {name:'col',eye:[axis(46),3.2,48],target:[axis(-30),24,-60],fov:64},
    {name:'northward',eye:[axis(-30)+1,2.9,-28],target:[60,620,-560],fov:62},
    {name:'back',eye:[axis(-20),2.9,-22],target:[axis(30),4,40],fov:62},
  ],
  must:[{evidence:'view',view:'northward',text:'The mountain that no man knows, over the end of the pass'}],
}
