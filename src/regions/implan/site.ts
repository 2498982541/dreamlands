import { clamp, place, view } from '../_kit-west/plan.ts'
export const hills=[[-30,-7,6],[40,-25,8],[-57,-46,9],[3,-69,10],[60,-69,7],[-50,36,4]]
export function height(x:number,z:number) {
  let h=0
  for(const [a,b,n] of hills) {
    const d=Math.hypot((x-a)*1.06,z-b)
    h=Math.max(h,5.5*Math.min(n,Math.max(0,n-1.72-d/3.8)))
  }
  return h
}
export const site=place('implan',162.75,'hoof-stairs',140,49,
  (x,z)=>height(x,z)*clamp((Math.hypot(x,z)-7)/6),(x,z)=>{
    const trail=Math.abs(x-2*Math.sin(.18*z))
    if(trail<3.2) return 'road'
    return trail<13 && Math.cos(.27*x+.38*z)+Math.sin(.41*x)>.52?'meadow':'stone'
  },[
    view([1,2.5,30],[-8,14,-10]),view([55,73,45],[-4,9,-24]),view([.8,1.98,2],[-3,1,-1],38),
  ])

site.matter={escarpment:'strata','debris-':'granite',kids:'plain','hoof-stairs':'strata',outline:'strata'}
site.climate={damp:.37,moss:.21,dust:.19,soot:.15}
