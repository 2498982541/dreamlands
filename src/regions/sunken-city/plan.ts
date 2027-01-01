import { mapToFrame } from '../../core/coordinates.ts'
import type { TerrainPatch } from '../../core/site.ts'

export const origin=mapToFrame('surface',.5465,.7796,-34)
export const temple=[-24,0,-48] as const
export const court=[13,13.5,126] as const
export const landing=[0,0,-48] as const
export const square=[-24,0,34] as const
export const columns=16
export const tau=2*Math.PI

function ease(x:number) {
  const f=Math.max(0,Math.min(1,x))
  return f*f*(3-2*f)
}

export function bed(x:number,z:number) {
  const slope=ease((z-52)/38)
  const top=court[1]*slope*(1-ease((Math.abs(x-13)-26)/62))*(1-ease((z-151)/48))
  const hills=ease((Math.abs(x+4)-49)/48)
  const edge=ease(Math.max((-z-74)/47,(Math.abs(x+5)-100)/56,(z-177)/45))
  const swell=3*Math.sin(.056*x+.07*z)+1.4*Math.cos(.14*z-.081*x)+.7*Math.sin(.35*x+.2*z)
  return top+hills*(9+swell)-edge*(22+swell)
}

export const terrain:TerrainPatch={
  bounds:[-278,-268,278,312],priority:10,feather:104,
  sample(x,z) {
    // The submerged traveller follows the bed even when stepping on a solid.
    const r=Math.hypot(x-temple[0],z-temple[2])
    const ramp=Math.max(0,Math.min(1.75,.392*(18.65-r)))+.625*ease((2.83-r)/1.55)
    return {height:bed(x,z)+ramp,ground:'silt',wetness:1,excluded:false}
  },
}
