import { mix, smooth } from '../../terrain/field.ts'
import { place,view,tau,clamp,polar } from '../_kit-west/plan.ts'

const step=52
export const turns=4.25
// In turns from the summit: where the way runs under the rock, and where it has slid away.
export const galleries=[[.3,.42],[1.02,1.14],[1.55,1.66],[2.22,2.36],[3.08,3.2],[3.93,4.04]] as const
export const slides=[[.62,.66],[1.25,1.29],[2.06,2.1],[3.27,3.295],[3.72,3.745]] as const
const high=(t:number)=>-33*t-7.2*t*t
// The mountain has shoulders and hollows, and the way goes round them.
export const girth=(a:number)=>1+.15*Math.sin(2*a)+.085*Math.cos(3*a)+.045*Math.cos(5*a)
export const road=(t:number,offset=0,rise=0)=>polar((20+t*step)*girth(t*tau)+offset,t*tau,high(t)+rise)
const around=(x:number,z:number)=>Math.hypot(x,z)/girth(Math.atan2(x,z))
export function cone(x:number,z:number,base:number) {
  const r=around(x,z),t=(r-20)/step
  const phase=t-Math.atan2(x,z)/tau, f=phase-Math.round(phase)
  const edge=Math.sign(f)*clamp((Math.abs(f)-.183)/.634)
  const own=high(Math.max(0,t-f+edge))
  // Below the last turn the slope runs out into whatever land is there.
  return mix(own,mix(Math.max(own,base),base,smooth((r-252)/74)),clamp((r-243)/12))
}
export const site=place('mt-thorin',490,'pilgrim',337,60,cone,(x,z)=>{
  const r=around(x,z), t=(r-20)/step,phase=t-Math.atan2(x,z)/tau
  return t<turns+.1 && Math.abs(phase-Math.round(phase))<.085?'stone':r<150+26*Math.sin(7*phase*tau)?'stone':r<215?'basalt':'meadow'
},[
  view([241,-268.14,0],[207,-260,61],52),view([321,210,340],[0,-147,0],55),view([1.2,1.88,5.6],[0,1,0],36),
])

site.matter={escarpment:'strata','debris-':'granite',winding:['flagstones',1.7],guard:'granite','low-guard':'granite',pilgrim:['sandstone','terracotta','bronze','oak'],niches:['sandstone','terracotta','bronze','oak']}
site.climate={damp:.37,moss:.21,dust:.19,soot:.15}
