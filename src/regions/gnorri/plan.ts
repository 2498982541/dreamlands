import type { Vec3 } from '../../core/frames.ts'

export const walks:Vec3[]=[
  [-140,-10,78],[-82,-12,42],[-173,-11,-45],[27,-9,-38],[-47,-10,-95],
  [-102,-13,-6],[-117,-10,59],[-104,-14,85],[15,-11,20],[-162,-11,1],
]
export const span=12
// An unfinished fold under the northern observation window. Further folds
// descend through the sediment, with the newest tier always at the light.
export const turns:Vec3[]=[]
const way=[[-116,14],[-56,14],[-56,-22],[-152,-22],[-152,-58],[-8,-58],[-8,50],[-32,50],[-32,98],[-176,98],
  [-176,-82],[16,-82],[16,122],[-200,122],[-200,-106],[64,-106],[64,74],[88,74],[88,-130],[-224,-130]]
for(let i=1;i<way.length;i++) {
  const [x,z]=way[i-1], dx=way[i][0]-x, dz=way[i][1]-z
  const n=Math.hypot(dx,dz)/span
  for(let j=0;j<n;j++) turns.push([x+(j+.5)*dx/n,Math.atan2(-dz,dx),z+(j+.5)*dz/n])
}

export const sink=32/turns.length
export function tiers(day:number) {
  const n=day%turns.length
  return [
    {count:n+1,depth:n*sink},
    {count:day>=turns.length?turns.length:0,depth:32+n*sink},
  ]
}
