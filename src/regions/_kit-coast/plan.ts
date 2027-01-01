import { localToFrame, mapToFrame } from '../../core/coordinates.ts'
import type { SiteDef, TerrainPatch } from '../../core/site.ts'
import { docks } from '../../terrain/decks.ts'
import { clamp } from '../../terrain/field.ts'

export function coast(id:string,u:number,v:number) {
  const origin=mapToFrame('surface',u,v)
  const dock=docks.get(id)!
  return {origin,yaw:Math.atan2(-dock.dx,-dock.dz),berth:Math.hypot(origin[0]-dock.x,origin[2]-dock.z)}
}

export const port=coast('sona-nyl',.1965,.8449)
export const sea=localToFrame(port,[0,0,port.berth])

export function summer(id:string,radius:number):SiteDef {
  return {
    id,scene:13,frame:'surface',zone:'ground',origin:[0,0,0],yaw:0,radius,
    realm:{id:'impasto',inks:[0xfff9ff,0xfff3dd,0xecffff],paper:0xffefd5,shadowFloor:.058},
    light:{name:'Southern seas',time:{mode:'clock'},sky:true,sun:true,
      ambient:0xc2c9ed,direct:0xffeed0,horizon:0xa8d6ec,hazeDistance:1760},
    anchors:{},owns:{},views:[],must:[],
  }
}

export function bank(bounds:TerrainPatch['bounds'],feather:number,level:(x:number,z:number)=>number,
  surface:(x:number,z:number)=>string):TerrainPatch {
  return {bounds,priority:13,feather,sample(x,z) {
    const height=level(x,z)
    return {height,ground:height<.6?'silt':surface(x,z),wetness:clamp(1-height*.5),excluded:false}
  }}
}
