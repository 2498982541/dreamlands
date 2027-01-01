import { mix,smooth } from '../../terrain/field.ts'
import { worn } from '../../terrain/grain.ts'
import { place,clamp,view,yards } from '../_kit-west/plan.ts'
export const rows=[-38,-15,15,38]
export const street=rows.flatMap((z,j)=>[-24,-11,11,24].map((x,i)=>({
  x,z,y:[6,2,-2,-6][j],a:0,type:(i+j*2)%3,
})))
street.push({x:0,z:-38,y:6,a:0,type:4})
// The Zuro runs close under the west side of the town.
function slope(x:number,z:number,base:number) {
  const stairs=-2*clamp((z-6)/4)-4*clamp((z-22)/9)+2*clamp((-z-6)/4)+4*clamp((-z-22)/9)
  return mix(stairs,base,smooth(Math.max((-x-32.5)/9,(x-40)/30,(Math.abs(z)-51)/28)))
}
const ground=worn(street.map(({x,z,type})=>[x,z+(type===1?6:5),3.4]),[[[0,-46],[0,58],[-5,80],[2,118]],[[-17.5,-46],[-17.5,50]],[[17.5,-46],[17.5,50]],
  ...[-31.8,-8.5,0,22,45].map(z=>[[-31,z],[31,z]] as const),[[31,0],[56,-4],[88,3]]],1.6)
export const site=place('sinara',83,'sun-benches',102,43,slope,ground,[
  view([2,-3.5,51],[0,5,-11],45),view([-41,42,57],[0,1,-2]),view([6.86,-.46,22.63],[8.26,-1.01,19.6],39),
])
site.matter={...yards,paving:'cobbles','':['plasterWarm','clayRoof','oak','trim'],elders:'plain'}
