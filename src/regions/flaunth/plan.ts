import { smooth } from '../../terrain/field.ts'

const turns=3,tau=Math.PI*2
export function trail(t:number) {
  const r=866-775*t,a=Math.PI+turns*tau*t
  return [Math.sin(a)*r,213+1092*t,Math.cos(a)*r] as const
}

export function flank(x:number,z:number,height:number) {
  const r=Math.hypot(x,z)
  // A saddle on the far side gives a way out from the vent.
  const lip=x>0?Math.max(13,77-1092*Math.atan2(x,-z)/(turns*tau)):77-64*smooth((z+40)/80)
  if(r<80) return lip*smooth((r-40)/40)
  const rim=lip+(height-lip)*smooth((r-118)/46)
  const turn=(866-r)*turns/775,a=(Math.atan2(x,z)+Math.PI)/tau
  const t=(a+Math.round(turn-a))/turns
  const d=Math.abs(r-866+775*t)
  const y=213+1092*Math.min(t,1)-1228
  return rim+(y-rim)*smooth((29-d)/21)*smooth((t+.03)/.03)*smooth((r-93)/19)
}

// Bearing, first and last radius and width of the glowing cracks in the cone.
export const fissures=Array.from({length:9},(_,i)=>({a:i*tau/9+.21*Math.sin(i*5),r0:108+14*Math.sin(i*3),r1:430+300*Math.abs(Math.sin(i*2.3)),wide:5.5+2.5*Math.sin(i*4.1)}))
export const seats=fissures.flatMap(({a,r0,r1})=>Array.from({length:Math.ceil((r1-r0)/95)},(_,k)=>{
  const r=r0+20+k*95,b=a+.10*Math.sin(r*.021+a*7)+.035*Math.sin(r*.083+a*21)
  return [r*Math.sin(b),r*Math.cos(b)] as const
}))
