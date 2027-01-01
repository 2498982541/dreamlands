import type { SiteDef } from '../../core/site.ts'
import { clamp, smooth } from '../../terrain/field.ts'
import { bank, coast, summer } from '../_kit-coast/plan.ts'

const {origin,yaw,berth}=coast('zar',.4125,.888)
export const gardens=[
  [0,210,1,1],[-48,203,1,.78],[72,201,1,.95],
  [-103,143,11,1.28],[41,143,11,.87],[119,142,11,1.42],
  [-62,75,22,1.22],[0,75,22,.84],[87,75,22,.95],
  [-132,0,32,.94],[0,0,32,1.7],[114,0,32,1],
  [-84,-74,53,1.52],[64,-74,53,1.06],[147,-74,53,.76],
  [0,-156,75,1.75],[98,-156,75,1.12],
]
export const flights=[[188,164,1,11],[122,96,11,22],[53,27,22,32],[-25,-55,32,53],[-96,-130,53,75]]
export function level(x:number,z:number) {
  const w=Math.abs(x)
  const shore=222+smooth((w-19)/65)*(10*Math.sin(x*.057)+6*Math.sin(x*.13)+3)
  const v=z+smooth((w-151)/76)*(15*Math.sin(.042*x)+9*Math.cos(z*.035))
  let y=1
  for(const [a,b,l,r] of flights) y+=(r-l)*clamp((a-v)/(a-b))
  const hills=smooth((w-155)/64)*(4*Math.sin(x*.064)+2*Math.cos(z*.12)+8)
  return Math.min(y+hills,1+(shore-z)*.37)
}
export const site:SiteDef={
  ...summer('zar',334),origin,yaw,owns:{zar:'belvedere'},
  anchors:{
    belvedere:{position:[0,32,0],landmark:'white-roofs'},
    landing:{position:[0,1.15,berth-4.2]},
    meadow:{position:[0,1,215]},
  },
  terrain:bank([-346,-325,357,400],109,level,x=>Math.abs(x)<5?'stone':'meadow'),
  views:[
    {name:'green-terraces',eye:[142,7,388],target:[-24,44,91],fov:32,reveal:{target:'white-roofs',minShare:.01}},
    {name:'forks',eye:[-4,3.1,224],target:[4,11,198],fov:54},
    {name:'forgotten',eye:[-8,34.1,-9],target:[4,34,12],fov:56},
  ],
  must:[
    {text:'林木与绿草层叠的海岸',evidence:'view',view:'green-terraces'},
    {text:'白顶神殿的分叉柱廊',evidence:'geometry',name:'white-roofs'},
    {text:'回程渐生的迷雾',evidence:'sequence',events:['forgetting']},
  ],
}
