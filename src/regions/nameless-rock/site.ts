import { mapToFrame } from '../../core/coordinates.ts'
import type { SiteDef } from '../../core/site.ts'
import { mix, smooth } from '../../terrain/field.ts'

export const lookout='architecture-cyclopean-summit'
export const town='architecture-cyclopean-dwellings'
export const door='architecture-bronze'
export const hall=22.85
export const pit=-68
export const berth=76

export function coast(z:number) {
  return 83-52*smooth((z-118)/56)+21*smooth((z-206)/44)
}

export const site:SiteDef={
  id:'nameless-rock',scene:21,frame:'surface',zone:'ground',
  origin:mapToFrame('surface',.54,.3616),yaw:0,radius:382,
  realm:{id:'carved',inks:[0xadb8bb,0xe1ebed,0xfffcf6],paper:0xe1eaee,shadowFloor:.224},
  light:{name:'Salt and slate',time:{mode:'clock'},sky:true,sun:true,
    direct:0xe3ecf6,ambient:0x828993,horizon:0x99a5b1,hazeDistance:960},
  matter:{buttresses:'strata','strata-':'granite','architecture-trim':'trim','architecture-soot':'soot',
    'architecture-bronze':'bronze','architecture-cyclopean':'cyclopean','architecture-flagstones':'flagstones',
    'architecture-monastery':'monastery','architecture-basaltPaving':'basaltPaving','granite-':'granite'},
  climate:{damp:.81,moss:.09,dust:.11,soot:.47},
  owns:{'nameless-rock':'high-road'},
  anchors:{
    'high-road':{position:[0,96,0],landmark:lookout},quay:{position:[0,1.25,59]},
    'tunnel-entry':{position:[0,hall,-24]},'tunnel-exit':{position:[0,hall,-49]},
    'bronze-door':{position:[0,hall,pit-18]},
  },
  terrain:{bounds:[-248,-221,248,292],priority:26,feather:35,
    sample(x,z){
      const u=Math.abs(x)
      const point=coast(z)
      const face=143-59*smooth((z-76)/145)
      const head=smooth((u-point)/8)*smooth((face-u)/23)*smooth((249-z)/29)
      const peak=smooth((188-Math.hypot(x,z))/50)
      const harbour=mix(peak,head,smooth((z-53)/10))
      const hill=.25+70*smooth((-z-10)/65)
      const rock=mix(hill,16+9*Math.sin(z*.096),smooth((u-69)/19)*smooth((z-26)/55))
      const roof=z<10 && z> -107 && u<74
      const inner=roof && z<8 && u<11 && z> -11
      const height=inner?96:mix(-13,rock,harbour)
      return {height,ground:'basalt',wetness:roof?.14:.56,excluded:roof}
    }},
  views:[
    {name:'jagged-rock',eye:[-9,37,238],target:[0,34,30],fov:49,reveal:{target:town,minShare:.0006}},
    {name:'headlands',eye:[-68,86,322],target:[-6,36,112],fov:44},
    {name:'cliff-village',eye:[-26,3.3,60],target:[-40,17,16],fov:58},
    {name:'high-road',eye:[40,76,47],target:[0,101,-8],fov:62},
    {name:'blind-houses',eye:[-34,10.5,30],target:[-17,12,20],fov:57},
    {name:'tunnel',eye:[0,hall+2,-15],target:[0,hall+4,-20],fov:57},
    {name:'round-vault',eye:[1,hall+2,-49],target:[-2,hall+5,pit],fov:65},
    {name:'bronze',eye:[6,hall+2,pit-11],target:[0,hall+4,pit-18],fov:58},
  ],
  must:[
    {evidence:'view',view:'jagged-rock',text:'A single channel opens between the granite headlands'},
    {evidence:'geometry',name:town,text:'The bulging stone town over the stagnant inner harbour'},
    {evidence:'absence',name:'windows',text:'No dwelling has windows'},
    {evidence:'view',view:'round-vault',text:'Beneath the dome, a pit with no bottom'},
    {evidence:'geometry',name:door,text:'The great door of bronze stays shut'},
    {evidence:'sound',name:'howling',text:'The howling out on the water ceases at dawn'},
    {evidence:'sequence',events:['footfall','pursuit'],text:'A second pair of steps behind the visitor at the door'},
  ],
}
