import type { Vec3 } from '../../core/frames.ts'
import type { LightProfile, RealmStyle } from '../../core/site.ts'

export const origin: Vec3 = [352,322,-5393.0752]
export const gate = 641.9232, last = 339, saddle = 14, join = 8, end = -864
export const realm: RealmStyle = {
  id:'carved', inks:[0x877e99,0xc2aec8,0xffcd83], paper:0xa797cf, shadowFloor:.055,
}
export const light: LightProfile = {
  name:'Grey noon', time:{mode:'fixed',hour:10}, sky:true, sun:false, direct:0,
  ambient:0x8a8098, horizon:0xb8a6cb, hazeDistance:25000,
}

export function smooth(t: number) {
  t = Math.min(1,Math.max(0,t))
  return t*t*(3-2*t)
}

export function axis(z: number) {
  if (z<=join) return -20*smooth(-z/16)*smooth((z+35)/17)+smooth(-z/40)*(2.7*Math.sin(z*.054)+.62*Math.sin(z*.132))
  return -115*smooth((z-76)/110)+574*smooth((z-186)/279)-411*smooth((z-465)/(gate-465))
}

export function height(z: number) {
  if (z<=saddle) return .046*z
  const rise = Math.min(112,z-saddle)
  // End the incline on a full road section before the gate landing.
  return .046*saddle-.91*rise-(268+.046*saddle-112*.91)*Math.min(1,Math.max(0,(z-126)/(Math.floor(gate)-126)))
}

export function width(z: number, side: number) {
  if (z<=join) {
    const opening = side>0 ? 27*smooth((z+36)/15)*smooth((join-z)/16)+.8*smooth((z-3)/5) : .84*smooth((z+48)/42)
    return 1.02+.19*Math.sin(.16*z)+.12*Math.cos(.43*z)+opening+4*smooth((-785-z)/79)
  }
  const slope = (axis(z+1)-axis(z-1))*.5
  const cut = side<0 ? 9*smooth(1-Math.abs(z-last)/13)+6*smooth(1-Math.abs(z-530)/10) :
    8*smooth(1-Math.abs(z-428)/14)
  const w = 1.78+.26*Math.sin(z*.092)+.55*smooth((z-80)/170)+2*smooth((z-last)/150)
  return Math.hypot(1,slope)*(w+cut)+3*smooth((z-610)/28)
}

export function point(z: number, dx=0, dy=0): Vec3 {
  return [axis(z)+dx,height(z)+dy,z]
}
export function lip(z: number) { return axis(z)-width(z,-1) }

export function roadPatch(x: number,z: number,base: number) {
  const d = x-axis(z)
  const margin = Math.abs(d)-width(z,Math.sign(d))
  const weight = smooth(1-Math.max(0,margin-6)/55)
  // One metre of ground north or south can move the slanting walls three
  // metres aside. Start the slope inside the rock, not in the road.
  const bend = Math.abs(axis(z+1)-axis(z-1))*.5
  const inside = z<642 && z>end+2 ? 3.2+2.4*bend : 1
  const level = height(z)-.18-.9*Math.min(inside,Math.max(0,margin))+Math.max(0,margin-inside)*1.5
  return {height:base+(level-base)*weight,ground:'basalt',wetness:0,excluded:margin<inside && z<645 && z>end}
}
