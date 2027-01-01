import type { Vec3 } from '../../core/frames.ts'
import type { RealmStyle, SiteDef, TerrainPatch, View } from '../../core/site.ts'
import { grids, smooth } from '../../terrain/field.ts'

export const vale:Vec3=[-750.264,-2680,1139.724]
export const crag:Vec3=[-4290.024,216,-1439.844]
export const city:Vec3=[-2759.568,173,-2220.156]
export const tower:Vec3=[-2669.784,173,-2939.712]
export const peaks:Vec3=[-179.568,3340,-1319.796]
export const mouth:Vec3=[-1919.52,173,-1890.024]
export const foot=-33, brink=41
export const cold:RealmStyle={id:'carved',inks:[0xb9bfc8,0xc8ccd0,0xadb3bd],paper:0x9ec6ed,shadowFloor:.054}
export const ember:RealmStyle={id:'carved',inks:[0xb8b0a8,0xaaa5a0,0xc2b6a8],paper:0xb08a70,shadowFloor:.081}
export const dim:RealmStyle={id:'carved',inks:[0xb4b2aa,0xa5a6a2,0xc4bca8],paper:0x9faeb8,shadowFloor:.068}
export function below(id:string,origin:Vec3,radius:number,landmark:string,realm:RealmStyle,views:View[],hazeDistance=480):SiteDef {
  return {
    id,origin,radius,frame:'underworld',zone:'ground',yaw:0,realm,scene:8,
    owns:{[id]:id},anchors:{[id]:{position:[0,0,0],landmark}},views,must:[],
    light:{name:'Death-fire',time:{mode:'fixed',hour:8},sky:false,sun:false,
      ambient:0x5a646e,direct:0,horizon:0,hazeDistance},
  }
}

export const ivory:RealmStyle={...cold,inks:[0xf6e6c0,0xe6cf9f,0xd9cbb0]}

export function patch({origin}:SiteDef,limits:TerrainPatch['bounds'],feather:number,
  shape:(x:number,z:number,h:number)=>number,ground='stone'):TerrainPatch {
  // The outermost coarse samples must stay untouched. Otherwise the newly
  // downsampled field meets its original height in a step at the page edge.
  const {step}=grids.underworld
  const bounds=limits.map((limit,i)=>{
    const centre=origin[i%2?2:0]
    const round=i<2?Math.floor:Math.ceil
    return step*(round((centre+limit)/step-.5)+.5)-centre
  }) as [number,number,number,number]
  return {bounds,priority:18,feather,sample(x,z,h) {
    return {height:shape(x,z,h),ground,wetness:.18,excluded:false}
  }}
}

// The lane between the two banks of refuse runs straight to the dangling rope.
export function bones(x:number,z:number) {
  const bank=smooth((Math.abs(x+1.2*Math.sin(z*.26))-1.5)/12)
  const ridge=1.4+.66*Math.sin(.13*z+x*.23)+.51*Math.cos(.36*x-.16*z)
  return bank*(ridge+2.6*smooth((20-Math.abs(x-15))/16))+.24*smooth(Math.abs(x)/5)*Math.sin(z*.36)
}
