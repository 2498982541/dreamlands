import type { SiteDef } from '../../core/site.ts'
import type { Vec3 } from '../../core/frames.ts'
import { smooth } from '../../terrain/field.ts'
import { mnar } from '../sarnath/plan.ts'

export const towns={
  ilarnek:{origin:[-7888,79,3055.4624],yaw:-.242,landmark:'high-temple',text:'伊拉尼克的高庙'},
  thraa:{origin:[-7776,53,2335.312],yaw:-.13,landmark:'vinegar-hall',text:'刹拉的醋坊'},
  kadatheron:{origin:[-7696,31,1582.9504],yaw:-.106,landmark:'cylinder-house',text:'卡达瑟隆的砖筒'},
} as const
export type Town=keyof typeof towns

export function lane(id:string,z:number){
  return id==='ilarnek'?-1.3-.082*Math.abs(z):id==='thraa'?-.023*Math.abs(z):0
}
export function town(id:Town):SiteDef {
  const {origin,yaw,landmark,text}=towns[id]
  const door:Vec3=[-6,0,0]
  const [first,inside]:SiteDef['views']=id==='ilarnek'?[
    {name:landmark,eye:[7,2,-4],target:[-18,13,0],fov:72},
    {name:'papyrus',eye:[-17.7,2.05,-1],target:[-27,4.15,4.75],fov:62},
  ]:id==='thraa'?[
    {name:landmark,eye:[5,2,-6],target:[-16,8,0],fov:64},
    {name:'vats',eye:[-15,2.1,2],target:[-23,4.7,5.4],fov:66},
  ]:[
    {name:landmark,eye:[6,2,10],target:[-16,10,0],fov:67},
    {name:'vault',eye:[-19,2.05,0],target:[-25,5.4,5],fov:72},
  ]
  return {
    ...mnar,id,origin,yaw,radius:77,owns:{[id]:'court'},
    anchors:{court:{position:[0,0,0],landmark},entry:{position:door},exit:{position:[-11,0,0]}},
    terrain:{bounds:[-84,-89,84,89],priority:19,feather:6,
      sample(x,z,h){
        const path=Math.abs(x-lane(id,z))<4.4||Math.abs(z)<5||Math.abs(x)<19&&Math.abs(z)<15
        return {height:h*smooth((Math.hypot(x,z)-59)/24),ground:path?'road':'meadow',wetness:.23,excluded:false}
      }},
    views:[
      first,inside,
      {name:'caravans',eye:[-3,2.3,-2],target:[11,3.5,1],fov:58},
    ],
    must:[{text,evidence:'geometry',name:landmark}],
  }
}
