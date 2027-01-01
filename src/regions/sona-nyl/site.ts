import type { SiteDef } from '../../core/site.ts'
import { localToFrame, frameToLocal } from '../../core/coordinates.ts'
import { bank, port, summer, sea } from '../_kit-coast/plan.ts'
import { smooth, clamp } from '../../terrain/field.ts'

const town={origin:localToFrame(port,[0,0,600]),yaw:port.yaw}
export const pier=port.berth-600
export const road=(z:number)=>smooth((353-z)/112)*smooth((z+508)/96)*32*Math.sin((z+547)/78)
export const crossings=[-650,-553,383,459]
export const summerhouses=[238,44,-135,-341].map((z,i)=>[road(z)+(i%2?-19:21),z,.77+i*.051])
export function level(x:number,z:number) {
  const w=Math.abs(x),d=Math.abs(x-road(z))
  const crest=60-52*clamp((z+506)/824)-7*clamp((z-424)/29)
  const undulation=Math.sin(.042*x+.021*z)*4.4+1.63*Math.cos(.12*x)+3.97*Math.sin(.032*z)
  const hills=smooth((z+507)/152)*smooth((326-z)/130)*smooth((d-10)/39)
  const shore=538+smooth((w-20)/92)*(7+18*Math.sin(x*.052))
  let h=crest+undulation*hills+smooth((w-128)/116)*(26+2*undulation)
  if(d>7 && d<43) for(const [a,b] of summerhouses) {
    const blend=smooth((16-Math.hypot(x-a,z-b))/6)
    h+=blend*(60-52*(b+506)/824-h)
  }
  return Math.max(-23,Math.min(h,1+(shore-z)*.41))
}
export const arch=frameToLocal(town,sea)
export const site:SiteDef={
  ...summer('sona-nyl',745),...town,owns:{'sona-nyl':'pagoda'},
  anchors:{
    pagoda:{position:[0,60,-600],landmark:'moon-pavilion'},
    port:{position:[0,1.15,pier-4.2]},
    gardens:{position:[0,8,382]},
  },
  terrain:bank([-366,-881,366,776],117,level,(x,z)=>Math.abs(x-road(z))<3?'sand':'meadow'),
  views:[
    {name:'crystal-arch',eye:frameToLocal(town,[sea[0],7,sea[2]+333]),target:frameToLocal(town,[sea[0],81,sea[2]+134]),fov:58,
      reveal:{target:'crystal-arch',minShare:.015}},
    {name:'white-walk',eye:[1,3.1,537],target:[-2,9,493],fov:47},
    {name:'pagodas',eye:[7,62.1,-548],target:[-6,68,-597],fov:54},
  ],
  must:[
    {text:'在满月下相交的海岬',evidence:'view',view:'crystal-arch'},
    {text:'绿野与花间白路',evidence:'view',view:'white-walk'},
    {text:'园中的宝塔',evidence:'geometry',name:'moon-pavilion'},
  ],
}
