import type { TerrainPatch } from '../../core/site.ts'
import { mix, smooth } from '../../terrain/field.ts'

export function mountain(side:number):TerrainPatch {
  const extent=side===1?275:343
  return {
    priority:15,bounds:[-extent,-extent,extent,extent],feather:24,
    sample(x,z,base) {
      const r=Math.hypot(x,z),a=Math.atan2(x*side,z)+side*.0016*r
      const cut=Math.abs(Math.sin(4*a+.37*Math.sin(a*8)+side*1.3))
      const crest=.42*Math.sin(3*a+side)+.29*Math.sin(7*a)+.3*Math.sin(17*a+.008*r)
      const ribs=Math.sin(.18*x+.24*z)*1.9+1.4*Math.sin(.48*z-.38*x)
      const y=-Math.max(0,r-9)*(1.08+.32*cut+.43*crest)+ribs*smooth((r-9)/55)
      return {height:mix(y,base,smooth((r/extent-.47)/.49)),ground:'snow',wetness:0,excluded:false}
    },
  }
}
