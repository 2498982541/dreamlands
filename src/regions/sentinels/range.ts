import { mapToFrame } from '../../core/coordinates.ts'
import type { Vec3 } from '../../core/frames.ts'
import type { LightProfile, RealmStyle } from '../../core/site.ts'

export const origin = mapToFrame('surface',.4925,.1843,472.375)
export const waste = mapToFrame('surface',.4875,.226,66)
export const realm: RealmStyle = {
  id:'carved', inks:[0x8f8973,0xded3b7,0xfff1cb], paper:0xb9ad94, shadowFloor:.002,
}
export const light: LightProfile = {
  name:'Under the low cloud', time:{ mode:'fixed',hour:11 }, sky:true, sun:false,
  direct:0, ambient:0x797362, horizon:0x809180, hazeDistance:5100,
}

// P1c relief chart, splitting the long western interval. At 985 the map pin
// is at the foot of the carving, where the shantak and the road meet.
const seats = [
  [778,307, 1.23,-122, .75,1], [813,286, 1.14,-131, .97,0],
  [832,279, .94,-228, .66,1], [851,272, 1.15,-54, .89,1],
  [886,262, 1.25,-115, .31,0], [919,253, .81,-241, .32,2],
  [956,260, 1.01,-69, .19,1], [985,265, 1.16,-98, .43,0],
  [1015,274, 1.12,-29,-.12,0], [1043,287, 1.2,-69,-.44,1],
  [1064,306, 1.25,196,-.82,0],
]
export const arc = seats.map(([u,v,scale,y,yaw,form],i) => ({
  x:(u-1000)*16-origin[0], y, z:(v-719)*16-origin[2]-(i===7 ? 392 : 0),
  scale,yaw,form,
}))
export type Seat = typeof arc[number]

export function onRock(s: Seat,x: number,y: number,z: number): Vec3 {
  const c = Math.cos(s.yaw)*s.scale, d = Math.sin(s.yaw)*s.scale
  return [s.x+c*x+d*z,s.y+y*s.scale,s.z-d*x+c*z]
}

export function spur(z:number) {
  return -.663*Math.max(0,z-18)-.14
}

export const forms = ['onyx','schist','fracture']
export const levels = [0,1,2,3]
export const walkers = [4,9]
export const watch = 'double-mitres'
export const walk = 'silent-stride'

export function plainGrid(site:string) {
  const north=site==='sentinels'
  function axis(start:number,count:number) {
    const step=north ? 32 : 8
    const a=Array.from({length:count},(_,i)=>start+i*step)
    // Resolve the flat landing and both sides of the ramp at the cairn.
    if(north) a.splice(a.indexOf(0),1,-24,-16,-8,0,8,16,24)
    return a
  }
  const x=north ? axis(-4000,189) : axis(-640,161)
  const z=north ? axis(-1280,107) : axis(-560,101)
  return {x,z,cols:x.length,rows:z.length}
}
