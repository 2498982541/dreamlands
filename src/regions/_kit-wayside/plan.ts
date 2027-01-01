import type { Vec3 } from '../../core/frames.ts'
import type { SiteDef, View } from '../../core/site.ts'
import { smooth } from '../../terrain/field.ts'
import { materials } from './materials.ts'

interface Outlook {
  id:string
  origin:Vec3
  yaw:number
  ground:string
  roadY:number
  rise:number
  close:[x:number,z:number,targetX:number,targetZ:number,pitch:number]
}

export const reach=10.4
// Use the same arm, focus and framing as Chase. These views also let price.ts time the road.
function camera(name:string,x:number,y:number,z:number,tx:number,tz:number,pitch:number):View {
  const a=Math.atan2(x-tx,z-tz),r=4.5*Math.cos(pitch-.12)
  const eye:Vec3=[x+r*Math.sin(a),y+1.45-r*Math.tan(pitch-.12),z+r*Math.cos(a)]
  return {name,eye,target:[tx,eye[1]+Math.tan(pitch-.075)*Math.hypot(eye[0]-tx,eye[2]-tz),tz],fov:62}
}
export function way({id,origin,yaw,ground,roadY,rise,close:[x,z,tx,tz,pitch]}:Outlook):SiteDef {
  const north=origin[2]<-3000
  const roadX=id==='mill'?12:0,dune=id==='galley'
  // Looking a little along the road keeps the traveller from masking the first glimpse.
  const glance=roadX?-6:5.7
  const roadPitch=.018+Math.atan2(rise-1.45-roadY,Math.hypot(roadX-glance,20))
  return {
    id:'wayside-'+id,origin,yaw,frame:'surface',zone:'ground',scene:null,owns:{},radius:reach,
    anchors:{road:{position:[roadX,roadY,20]},near:{position:[x,0,z]}},
    terrain:{bounds:[-17,-17,17,dune?34:17],feather:7,priority:18,
      sample:(_x,z,base)=>({height:dune?base*smooth((z-10)/7):0,ground,wetness:ground==='sand'?.39:.12,excluded:false})},
    realm:{id:north?'carved':'impasto',inks:[0xffffff,0xfff8eb,0xf0f6ff],shadowFloor:north?.12:.06,paper:north?0x13101d:0xf7eeda},
    light:{name:id,sky:true,sun:true,ambient:north?0xa2b5cf:0xc2d3ec,direct:0xffedd3,horizon:0xc3dbea,hazeDistance:12000,time:{mode:'clock'}},
    matter:{'':materials,'foliage-':'plain','barrel-':'oak','crate-':'oak','bench-':'oak','sack-':'canvas'},
    climate:{damp:.43,moss:.39,dust:.16,snow:ground==='snow'?.72:0,soot:.18},
    views:[camera('road',roadX,roadY,20,glance,0,roadPitch),camera('near',x,0,z,tx,tz,pitch)],
    must:[{evidence:'view',text:id,view:'near'}],
  }
}
