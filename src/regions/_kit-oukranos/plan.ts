import type { SiteDef, TerrainPatch } from '../../core/site.ts'
import { at } from '../_kit-west/plan.ts'
import { clamp } from '../../terrain/field.ts'

export function summer(id:string,radius:number,landmark:string,y:number):SiteDef {
  return {
    id,scene:9,frame:'surface',zone:'ground',origin:at(id),yaw:0,radius,
    realm:{id:'impasto',inks:[0xfffcff,0xfffaf1,0xf9fbff],paper:0xffefcf,shadowFloor:.075},
    light:{name:'Oukranos',time:{mode:'clock'},sky:true,sun:true,
      direct:0xfff2df,ambient:0xc5cef1,horizon:0xb4dfff,hazeDistance:3300},
    owns:{[id]:id},anchors:{[id]:{position:[0,y,0],landmark}},views:[],must:[],
  }
}

export function land(bounds:TerrainPatch['bounds'],feather:number,
  height:(x:number,z:number,h:number)=>number,kind:(x:number,z:number)=>string):TerrainPatch {
  return {bounds,priority:14,feather,sample(x,z,h) {
    return {height:height(x,z,h),ground:kind(x,z),wetness:0,excluded:false}
  }}
}

export type Point=[number,number]
export function distance(path:Point[],x:number,z:number) {
  let d=Infinity
  for(let i=1;i<path.length;i++) {
    const [a,b]=path[i-1],dx=path[i][0]-a,dz=path[i][1]-b
    const t=clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz))
    d=Math.min(d,(x-a-t*dx)**2+(z-b-t*dz)**2)
  }
  return Math.sqrt(d)
}
