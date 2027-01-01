import { place,view } from '../_kit-west/plan.ts'

export const floor=(z:number)=>-.195*Math.max(0,-z-23)+.13*Math.max(0,z-38)
export const crown=(z:number)=>Math.max(0,365-1.37*Math.abs(z)+12*Math.sin(.069*z)+5*Math.cos(.18*z))
export function rift(x:number,z:number) {
  const u=Math.abs(x), y=floor(z)
  const foot=(u-9.1)*1.34
  const ridge=crown(z)*.75-1.02*Math.abs(u-92)
  return y+Math.max(0,Math.min(foot,ridge))
}
export const site=place('mt-sidrak',382,'slit',372,96,rift,(x,z)=>Math.abs(x)<7.2+1.52*Math.cos(.065*z)?'road':'stone',[
  view([7,33.65,279],[0,152,0],76),view([275,465,416],[0,158,0],51),view([-1,2.4,28],[0,12,-24],67),
])

site.matter={escarpment:'strata','debris-':'granite',noon:'path',summits:'strata',slit:'granite',outline:'strata'}
site.climate={damp:.37,moss:.21,dust:.19,soot:.15}
