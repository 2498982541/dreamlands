import chart from '../../../docs/world/locations.json' with { type:'json' }
import { mapToFrame } from '../../core/coordinates.ts'
import type { Vec3 } from '../../core/frames.ts'
import type { SiteDef, TerrainPatch, View } from '../../core/site.ts'

export const tau=2*Math.PI
export const sides=[-1,1]
export const clamp=(v:number)=>Math.max(0,Math.min(1,v))
export const polar=(r:number,a:number,y=0):Vec3=>[r*Math.sin(a),y,r*Math.cos(a)]
export const at=(id:string,y=0)=>{
  const p=chart.locations.find(l=>l.id===id)!
  return mapToFrame('surface',p.u!,p.v!,y)
}
export function view(eye:Vec3,target:Vec3,fov=49) {
  return {eye,target,fov}
}
export type Height=(x:number,z:number,base:number)=>number
// The things of yard.ts in a place that names a material for everything of its own.
export const yards={cart:'oak',barrel:'oak',crate:'oak',bench:'oak',tub:'oak',stall:'oak',hull:'oak',sacks:'canvas',canvas:'canvas',pot:'terracotta',
  'wall-low':'limestone',thatch:'thatch','wall-well':'limestone',strewn:'granite',paving:'flagstones'} as const
type Land=string|((x:number,z:number)=>string)

export function place(id:string,level:number,landmark:string,radius:number,feather:number,
  height:Height,land:Land,views:Omit<View,'name'>[],yaw=0,
  bounds:TerrainPatch['bounds']=[-radius,-radius,radius,radius]):SiteDef {
  return {
    id,scene:null,frame:'surface',zone:'ground',origin:at(id,level),yaw,radius,
    anchors:{[id]:{position:[0,0,0],landmark}},owns:{[id]:id},must:[],
    realm:{id:'impasto',inks:[0xfffcf5,0xffefe2,0xeffaff],paper:0xffefcf,shadowFloor:.065},
    light:{name:'West',sky:true,sun:true,ambient:0x839aca,direct:0xffe3b6,horizon:0xc6dce1,
      hazeDistance:12700,time:{mode:'clock'}},
    terrain:{bounds,priority:9,feather,
      sample(x,z,base){
        const ground=typeof land==='string'?land:land(x,z)
        return {height:height(x,z,base),ground,wetness:ground==='silt'?.85:ground==='meadow'?.35:0,excluded:false}
      }},
    views:views.map((v,i)=>({...v,name:['approach','air','landmark','evening'][i]})),
  }
}
