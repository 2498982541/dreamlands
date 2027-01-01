import type { RealmStyle, SiteDef } from '../../core/site.ts'
import { mapToFrame } from '../../core/coordinates.ts'
import { clamp, smooth } from '../../terrain/field.ts'
import type { Point } from './stone.ts'

export const ochre:RealmStyle={id:'carved',inks:[0xa48c60,0xffdd8d,0xcab173],paper:0xd3b682,shadowFloor:.013}
export const cloud={name:'Low cloud',sky:true,sun:false,direct:0,ambient:0x776749,
  horizon:0xcdad56,hazeDistance:1850,time:{mode:'fixed' as const,hour:16}}
export const hearth=[0,-19] as const
export const huts=[
  [19,23,2.8,3.1],[6,22,2.88,2.95],[-5,25,2.18,3.3],[-16,5,1.54,3.1],
  [-27,9,1.45,3.6],[-34,-2,1.28,2.7],[-23,-9,.94,3.1],[-33,-18,1.22,2.65],
  [18,-6,-1.39,2.8],[27,-9,-1.66,3.45],[16,-20,-1.8,2.6],
] as const
export const bend:Point[]=[[119,83],[26.24,19.41],[17.76,14.57],[9.81,12.27],[2.38,12.5],
  [-4.51,15.26],[-10.88,20.56],[-16.71,28.39],[-74,122]]

export function trail(path:Point[],x:number,z:number){
  for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],dx=path[i][0]-a,dz=path[i][1]-b
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz))
    if((x-a-t*dx)**2+(z-b-t*dz)**2<3.25**2) return true
  }
  return false
}
export function shelf(x:number,z:number) {
  const h=.36*Math.sin(x*.14+z*.09)+.3*Math.sin(z*.21-x*.075)
  const hill=(x*.065+z*.054+h)*smooth((Math.hypot(x,z)-8)/9)
  const plain=-1.375+(hill+1.375)*smooth((Math.hypot(x,z+19)-6)/5)
  return Math.round(8*plain)/8
}

export const site:SiteDef={
  id:'leng',frame:'surface',zone:'ground',origin:mapToFrame('surface',.6125,.2503,495.25),
  scene:20,owns:{leng:'hamlet'},yaw:0,radius:545,realm:ochre,light:cloud,
  matter:{'scree-straw':'plain'},climate:{damp:.7,moss:.55,dust:0,snow:0,soot:.7},
  terrain:{bounds:[-110,-110,110,110],priority:23,feather:46,
    sample(x,z) {
      const road=trail(bend,x,z)
      return {height:shelf(x,z),ground:road?'road':'basalt',wetness:0,excluded:false}
    }},
  anchors:{hamlet:{position:[0,0,0],landmark:'granite'},fire:{position:[0,-1.375,-19]}},
  views:[
    {name:'barren-plateau',eye:[28,shelf(28,19)+2.35,19],target:[-9,.34,-9],fov:51,
      reveal:{target:'granite',minShare:.004}},
    {name:'across-leng',eye:[47,13,37],target:[-19,4,-23],fov:47},
    {name:'granite',eye:[-10,shelf(-10,2)+2,2],target:[-23,.32,2],fov:59},
    {name:'crotala',eye:[11,2,-6],target:[-1,-.22,-19],fov:43},
    {name:'still',eye:[3,.56,-12],target:[-.2,-.27,-19],fov:55},
  ],
  must:[
    {evidence:'view',view:'barren-plateau',text:'Granite hovels and fires far apart under the cloud'},
    {evidence:'geometry',name:'horned',text:'Wide mouths, small horns, tails and split hooves'},
    {evidence:'sequence',events:['dance','still'],text:'The dance stops on approach'},
    {evidence:'sound',name:'crotala',text:'A whine of pipes and the rattle of crotala'},
  ],
}
