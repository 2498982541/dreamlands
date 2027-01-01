import { mapToFrame } from '../../core/coordinates.ts'
import type { TerrainPatch } from '../../core/site.ts'
import { clamp, mix, smooth } from '../../terrain/field.ts'
import type { Point } from '../_kit-baharna/stone.ts'

export const origin=mapToFrame('surface',.5525,.8658)
export const rim:Point[]=[[-624,-400.3264],[-256,-304.3264],[464,-64.3264],[304,287.6736]]
export function highway(x:number,z:number) {
  let gap=Infinity
  for(let i=1;i<rim.length;i++) {
    const [u,v]=rim[i-1], dx=rim[i][0]-u,dz=rim[i][1]-v
    const a=clamp(((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz))
    gap=Math.min(gap,Math.hypot(x-u-dx*a,z-v-dz*a))
  }
  return gap
}
export const terrain:TerrainPatch={
  bounds:[-440,-435,545,204],feather:34,priority:11,
  sample(x,z,base) {
    const lane=highway(x,z)
    // The spit between the sea and Yath has two narrow breaks in the coarse field.
    const height=mix(base,Math.max(1.87,base),smooth((21-lane)/15))
    const beach=2.56+.74*Math.sin(.07*x+.055*z)+.48*Math.sin(.16*z-.086*x)
    const shingle=height<beach || lane<6.2 || Math.sin(x*.17+z*.2)+Math.cos(z*.17)>.97
    const ground=lane<3.8?'road':height<1.52?'sand':shingle?'stone':'meadow'
    return {height,ground,wetness:clamp(.55-height*.32),excluded:false}
  },
}
