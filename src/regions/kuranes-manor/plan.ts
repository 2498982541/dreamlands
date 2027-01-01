import { type Placement, frameToLocal, localToFrame } from '../../core/coordinates.ts'
import type { TerrainPatch, View } from '../../core/site.ts'
import { clamp, mix, smooth } from '../../terrain/field.ts'

export const port={origin:[1374,32,1970] as const,yaw:-Math.PI/2}
export const lane=(x:number)=>-12-6*Math.sin(clamp((x-20)/80)*Math.PI)
export const slope=(x:number)=>-28*clamp((x-20)/78)
export const drive=(z:number)=>-12*clamp((z-24)/29)
export const cross=59
export const pew=slope(cross)
export const turf=(x:number,z:number)=>{
  const down=slope(x)
  const field=mix(drive(z),down,smooth((x-15)/11))
  const yard=smooth((z+14)/9)*(1-smooth((Math.abs(x-cross)-12)/11))
  return mix(field,pew,yard)-smooth((x-105)/13)*8
}
export const terrain:TerrainPatch={
  bounds:[-88,-58,139,79],priority:18,feather:16,
  sample(x,z,base){
    const park=Math.max(-x-20,Math.abs(z-10)-34)
    const wharf=Math.max(12-x,Math.abs(z+7)-25)
    const trail=Math.max(-x-58,Math.abs(z-51)-4)
    const blend=smooth(Math.min(park,wharf,trail)/20)
    const height=mix(turf(x,z),base,blend)
    const hillRoad=Math.abs(.7385*x+.6743*z+19.77)
    const path=Math.min(Math.max(Math.abs(x),-z,z-51),Math.max(Math.abs(z-51),x,-58-x),
      Math.max(Math.abs(z+12),-x,x-23),Math.max(Math.abs(z-lane(x)),18-x),Math.max(Math.abs(x-cross),-z-16,z-16))
    return {height,ground:path<1.8||hillRoad<2.3?'road':x>104?'silt':'meadow',wetness:x>100?.74:.23,excluded:false}
  },
}
export const approach:View={name:'gothic-manor',eye:[5,2.55,26],target:[0,6.1,0],fov:55}
export function fromHills(hills:Placement):View {
  const at=(p:View['eye'])=>frameToLocal(hills,localToFrame(port,p))
  return {...approach,eye:at(approach.eye),target:at(approach.target),reveal:{target:'trevor-towers',minShare:.008}}
}
