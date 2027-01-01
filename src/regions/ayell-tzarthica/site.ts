import { place,view,clamp } from '../_kit-west/plan.ts'

export function fault(x:number,z:number) {
  const u=Math.abs(x)
  return Math.max(0,1-Math.abs(z+.12*x)/114)*clamp((u-9)/38)*(35+8*Math.sin(.093*x))
    -.28*Math.max(0,Math.abs(z)-126)
}
export const site=place('ayell-tzarthica',391,'chain',291,102,fault,'basalt',[
  view([5,2.24,125],[0,66,0],66),view([153,181,236],[15,63,0],48),
  view([-4,2,31],[0,23,0],51),
])

// The chain sockets are inside the summits. The visible landmark is the range itself.
site.anchors={...site.anchors,teeth:{position:[0,0,0],landmark:'escarpment'}}
site.owns={[site.id]:'teeth'}
site.matter={escarpment:'strata','debris-':'granite',chain:'iron',links:'iron',bell:['bronze','iron'],outline:'strata'}
site.climate={damp:.37,moss:.21,dust:.19,soot:.15}
