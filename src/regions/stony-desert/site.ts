import type { SiteDef } from '../../core/site.ts'
import { desertPin, inks, ledge, origin, relief, roadPoint, sun } from '../hatheg-kla/plan.ts'

const beside=(m:number,off:number)=>{
  const [x,,z]=roadPoint(m),[a,,b]=roadPoint(m+2),l=Math.hypot(a-x,b-z)
  return [x-(b-z)/l*off,z+(a-x)/l*off] as const
}
export const fires=[[desertPin[0]+8,desertPin[2]-9],beside(330,10),beside(520,-11)] as const
export const site:SiteDef={
  id:'stony-desert',scene:4,owns:{'stony-desert':'outcrop'},origin,yaw:0,frame:'surface',zone:'ground',
  radius:1670,realm:inks,light:sun,
  matter:{cleft:['strata',1.6],yardangs:['strata',2.4],pavement:['strata',.8],flints:'granite',hearth:'granite'},climate:{damp:.05,moss:0,dust:.75,soot:.1},
  anchors:{outcrop:{position:desertPin,landmark:'cleft'}},
  terrain:{bounds:[-112,610,1170,1400],priority:15,feather:32,sample(x,z,base){
    if(ledge(x,z).d>=212) return {height:base,ground:'basalt',wetness:.29,excluded:false}
    return relief(x,z,base)
  }},
  views:[
    {name:'thirteenth-day',eye:[-384,145,-436],target:[-412,148,-411],fov:49},
    {name:'beyond-hatheg',eye:[740,126,1029],target:[0,515,0],fov:55},
  ],
  must:[{text:'石漠',evidence:'view',view:'thirteenth-day'}],
}
