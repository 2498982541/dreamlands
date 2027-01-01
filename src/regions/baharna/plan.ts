import { mapToFrame } from '../../core/coordinates.ts'
import type { TerrainPatch } from '../../core/site.ts'
import { docks } from '../../terrain/decks.ts'
import { clamp, mix, smooth } from '../../terrain/field.ts'
import type { Point } from '../_kit-baharna/stone.ts'

const berth=docks.get('baharna')!
export const port={origin:mapToFrame('surface',.533,.8484),yaw:Math.atan2(-berth.dx,-berth.dz)}
export const pier=Math.hypot(berth.x-port.origin[0],berth.z-port.origin[2])
export const quay=1.25, west=-146, east=136
export const level=(i:number)=>quay+i*11
export const face=(i:number)=>118-i*40
export const road=(z:number)=>-.7528*z
export const thon:Point=[91,280], thal:Point=[-91,237]
export const moles:Point[][]=[[[113,143],[117,219],[113,261],thon],[[-131,143],[-131,157],[-113,189],thal]]
export const alley=[64,67,62,64,60,63]
export const lanes=(i:number):[number,number,number][]=>{
  const z=face(i)
  const left:[number,number,number]=i<3?[road(z),road(z-28),6]:[i===4?-69:-73,i===4?-69:-73,5]
  return [left,[0,0,i===0?8:6],[alley[i],alley[i],4.4]]
}
// Both towpaths turn about the same centre. Distances across the cut are signed.
export const bend=32, canal=-36, centre=canal-bend, elbow=66
export function canalAt(t:number,r:number):Point {
  if(t<=0) return [canal+r,elbow-t]
  if(t>=Math.PI*bend/2) return [centre-(t-Math.PI*bend/2),elbow-bend-r]
  const a=t/bend
  return [centre+(bend+r)*Math.cos(a),elbow-(bend+r)*Math.sin(a)]
}
export const outlet=Math.PI*bend/2+centre-west
export function canalDistance(x:number,z:number) {
  if(x<centre) return Math.abs(z-elbow+bend)
  if(z>elbow) return Math.abs(x-canal)
  return Math.abs(Math.hypot(x-centre,z-elbow)-bend)
}

export function grade(z:number) {
  const course=clamp((118-z)/240)*6
  return level(Math.floor(course)+clamp((course%1)*40/28))
}
export const terrain:TerrainPatch={
  bounds:[-312,-285,268,357],priority:16,feather:18,
  sample(x,z,base) {
    const gap=Math.max(x-east,west-x,z-148,-146-z)
    const top=grade(z)
    const taper=clamp(1-gap/116)
    let height=mix(base,Math.max(quay,top-.16),.73*taper+.27*smooth(taper))
    // The landing and the mount are sampled by the coarse field too.
    if(Math.abs(x)<12 && z>-7 && z<12) height=level(3)
    if(z>=117 && z<150) height=quay
    const shore=-117+Math.min(0,148-z)*.17
    const sea=smooth((z-147)/6)*smooth((x-shore+4)/10)
    height=mix(height,Math.min(-8,base),sea)
    if(z>145) height=mix(height,quay-.12,smooth((21-Math.hypot(x+131,z-157))/11))
    const lane=Math.abs(x-road(z))
    if(z>145) height=mix(height,mix(quay,Math.max(quay,base),smooth((z-151)/26)),smooth((19-lane)/11))
    // The Oriab road crosses the head of Thal's mole on the stone deck.
    if(z>145 && z<198) {
      const bank=x+131-Math.max(0,z-157)*18/32
      height=mix(height,Math.min(height,quay-.08),smooth((23-Math.abs(bank))/15))
    }
    const canalGap=canalDistance(x,z)
    // The cut continues out into the inlet of Yath beyond the stone portal.
    const inlet=Math.abs(z-34-.013*Math.max(0,west-x)**2)
    if(x<west+1) {
      const slope=clamp((west-x)/66)
      const bank=1.16+Math.max(0,inlet-15)*slope*.14
      height=mix(height,Math.min(height,bank),smooth((80-inlet)/47))
      height=mix(height,-4,smooth((9+24*slope*slope-inlet)/4))
    }
    if(x>=west && z<=155 && canalGap<9) height=mix(-5,height,smooth((canalGap-6)/3))
    if(x>west && x<east && z<=118 && z>=-146 && canalGap<20)
      height=Math.min(height,mix(-5,height,smooth((canalGap-14)/6)))
    // Exclusions stop inside the masonry. The natural field rises into its skirt.
    const excluded=gap < -1.8 && z<122 && canalGap>6
    return {height,ground:lane<4.5 && z>140?'road':gap<4?'stone':'meadow',wetness:clamp(.52-height*.15),excluded}
  },
}
