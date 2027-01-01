import { place,view,clamp } from '../_kit-west/plan.ts'

export const giants=[[-71,111,-1],[0,136,1],[69,92,-1]]
export function rise(x:number,z:number) {
  const d=Math.abs(x)
  if(z>=-8) return 0
  let h=0
  for(const [u,v,r] of giants) {
    const a=(x-u-.16*(z+55)*r)/56,b=(z+82)*.014
    h=Math.max(h,v*.43*clamp(1-a*a-b*b)**1.34)
  }
  return h+Math.max(0,-z-128)*clamp((190-d)/62)*.45
}
export const site=place('bleak-mountains',438,'dull-hills',269,110,rise,'stone',[
  view([-9,2.73,84],[0,9,-19],39),view([62,186,166],[0,0,34],51),view([-4,2,17],[0,5,-2],53),
])

site.matter={escarpment:'strata','debris-':'granite','dull-hills':'granite',outline:'strata'}
site.climate={damp:.37,moss:.21,dust:.19,soot:.15}
