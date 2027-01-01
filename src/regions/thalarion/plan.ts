import { clamp } from '../../terrain/field.ts'

export const threshold=185
export const end=-46
export const road=(z:number)=>1+30*clamp((162-z)/142)
export function level(x:number,z:number) {
  const level=road(z)
  const edge=203-Math.min(60,Math.max(0,Math.abs(x)-29)*.46)
  return Math.max(-17,Math.min(level,level+.5*(edge-z)))
}
