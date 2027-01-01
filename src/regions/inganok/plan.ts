import { at, clamp } from '../_kit-west/plan.ts'
import { harbour } from '../_kit-west/coast.ts'
import type { TerrainPatch } from '../../core/site.ts'

export const origin=at('inganok',18)
export const yaw=harbour('inganok').yaw
export const quay=-16.85, crown=11.52, shrine=14.4
export const court=-22.5, temple=-102
export const hill=(z:number)=>quay+(crown-quay)*clamp((126-z)/52)-crown*clamp((64-z)/28)+shrine*clamp((-z-40)/32)

export const terrain:TerrainPatch={
  bounds:[-172,-286,266,206],priority:18,feather:29,
  sample(x,z,base) {
    const a=Math.abs(x)
    const gap=Math.abs(x+.95443*z)
    if(z< -111 && gap<39) {
      const road=shrine+21.6*clamp((-z-143)/69)
      const part=clamp((39-gap)/20)
      const side=z> -150&&x<135 ? shrine-1.4 : base
      return {height:side+(road-.24-side)*part,ground:gap<5?'road':'basalt',wetness:.19,excluded:false}
    }
    if(z< -185||x>155) return {height:base,ground:'basalt',wetness:.13,excluded:false}
    if(z>158) return {height:Math.min(base,-19.5),ground:'blackSand',wetness:.94,excluded:false}
    const edge=clamp((a-125)/20)
    const paving=hill(z)-1.41-3.69*clamp((18-Math.hypot(x+2,z-court))/3)
    const h=z>=128?quay-.16-.18*Math.max(0,z-144):paving
    return {height:h+(base-h)*edge,ground:'basalt',wetness:z>120?.47:.14,excluded:false}
  },
}
