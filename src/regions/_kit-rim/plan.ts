import chart from '../../../docs/world/locations.json' with { type:'json' }
import { mapToFrame } from '../../core/coordinates.ts'
import type { Vec3 } from '../../core/frames.ts'
import type { SiteDef, TerrainPatch, View } from '../../core/site.ts'

export const sides=[-1,1]
export const pi=Math.PI
export const origin=(id:string,y:number)=>{
  const p=chart.locations.find(p=>p.id===id)!
  return mapToFrame('surface',p.u!,p.v!,y)
}

export function relief(bounds:TerrainPatch['bounds'],feather:number,land:string|((x:number,z:number)=>string),
  height:(x:number,z:number,base:number)=>number):TerrainPatch {
  return {bounds,feather,priority:18,sample(x,z,h){
    const y=height(x,z,h),ground=typeof land==='string'?land:land(x,z)
    return {height:y,ground,wetness:ground==='silt'?.7:0,excluded:false}
  }}
}
export function view(name:string,eye:Vec3,target:Vec3,fov=54):View {
  return {name,eye,target,fov}
}
export function rim(id:string,y:number,landmark:string,radius:number,terrain:TerrainPatch,
  views:View[],yaw=0):SiteDef {
  const p=origin(id,y), north=p[2]<-2900
  return {id,scene:null,frame:'surface',zone:'ground',origin:p,yaw,radius,terrain,
    realm:{id:north?'carved':'impasto',inks:north?[0xd9f5fe,0xffedc1,0xdcebff]:[0xfff9f4,0xfff4dd,0xe8f4ff],
      paper:north?0x111324:0xffefd4,shadowFloor:id==='unknown-lands'?.73:north?.37:.06},
    light:{name:id,sky:true,sun:true,ambient:0x91a3cb,direct:0xffe3ba,horizon:0xbecfd9,
      hazeDistance:north?2200:6300,time:{mode:'clock'}},
    anchors:{[id]:{position:[0,0,0],landmark}},owns:{[id]:id},views,must:[]}
}
