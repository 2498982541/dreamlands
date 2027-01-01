import { frameToLocal, localToFrame, mapToFrame } from '../../core/coordinates.ts'
import type { TerrainPatch } from '../../core/site.ts'
import { clamp, mix, smooth } from '../../terrain/field.ts'
import { origin as ngranek, way } from '../ngranek/plan.ts'

export const origin=mapToFrame('surface',.562,.8783)
export const court=6.5
export const entrance=12
export const post=[-6.8,court,-4.48] as const
export const hitch=[-4.44,court,-5.85] as const
export const track=(z:number)=>-z*(z<0?160/352:448/208)
// The first steps of the way up Ngranek, which leaves this road.
const climb=[0,8,16,24].map(m=>frameToLocal({origin,yaw:0},localToFrame({origin:ngranek,yaw:0},way(m))))
function climbing(x:number,z:number) {
  return Math.min(...climb.slice(1).map(([u,,v],i)=>{
    const [a,,b]=climb[i], t=clamp(((x-a)*(u-a)+(z-b)*(v-b))/((u-a)**2+(v-b)**2))
    return Math.hypot(x-a-t*(u-a),z-b-t*(v-b))
  }))
}
export function relief(x:number,z:number) {
  const bank=Math.max(0,-z-11)
  const tide=bank*(.186+.007*Math.sin(x*.24))+.002*bank*Math.min(25,Math.max(-15,-x))
  const dust=.29*Math.sin(.17*x+.13*z)+.24*Math.sin(.31*z-.09*x)
  return court-Math.min(9,tide)+dust*smooth((Math.abs(x)-19)/28)
    +Math.max(0,z-17)*.132+Math.max(0,x-54)*.074
}
export const terrain:TerrainPatch={
  bounds:[-178,-228,226,124],priority:21,feather:18,
  sample(x,z,base) {
    // The temple stands beside the road. A narrow arm of the lake reaches the camp.
    const r=Math.max(-x-68,x-92,z-38,-z-65)
    let height=mix(base,relief(x,z),smooth(1-r/38))
    const arm=Math.abs(x+.42*Math.max(0,-z-63)+14)
    height=mix(height,Math.min(-3,base),smooth((74-arm)/43)*smooth((-z-47)/23)*smooth((z+180)/32))
    const lane=Math.abs(track(z)-x)/(z<0?1.098:2.376)
    const shore=clamp((-z-13)/48)
    const road=z<0?mix(court,2.85,smooth(shore)):court+Math.max(0,z-12)*.24
    height=mix(height,road,smooth((14-lane)/10)*smooth((z+178)/73)*smooth((88-z)/20)*smooth((climbing(x,z)-2)/6))
    const cut=Math.max(entrance-x,x-46,Math.abs(z)-4.25)
    const excluded=cut<0
    if(excluded) height=.38
    return {height,ground:lane<3?'road':height<2?'silt':'stone',wetness:clamp(.76-height*.25),excluded}
  },
}
