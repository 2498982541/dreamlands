import { random } from '../../core/random.ts'
import { mix,smooth } from '../../terrain/field.ts'
import { along,worn } from '../../terrain/grain.ts'
import { clamp,place,view,sides } from '../_kit-west/plan.ts'

const rng=random('jaren')
export const banks=sides.flatMap(k=>Array.from({length:9},(_,i)=>({
  x:k*(24+rng()*4.5),y:17,z:11*(i-4),a:-k*Math.PI/2,type:i===4 && k===1?4:Math.floor(4*rng()),
})))
// An arm of the Zuro leaves its bend south-east of the town, runs under the nine bridges
// and falls away over the brow of the hill in the north.
export const arm=[[80,38],[70,62],[47,78],[20,80],[5,71],[0,56],[0,-50],[-3,-72],[4,-96],[-2,-120],[-6,-146],[-9,-176],[-12,-205]] as const
const lengths=arm.map(([x,z])=>along(arm,x,z).at)
const falls=[3.1,2.2,1.2,.4,.1,0,0,-.5,-1.3,-2.4,-2.9,-3.3,-3.7]
function bedAt(at:number) {
  const i=Math.max(1,lengths.findIndex(l=>l>=at)), t=(at-lengths[i-1])/(lengths[i]-lengths[i-1])
  return mix(falls[i-1],falls[i],smooth(t))
}
export function chasm(x:number,z:number,base:number) {
  const {d,at}=along(arm,x,z)
  const town=mix(17,base,smooth(Math.max((Math.abs(x)-36)/(x>0?10:27),(Math.abs(z)-53)/27)))
  const bed=Math.min(bedAt(at),town-1.3)
  // Past the brow the arm is a brook in a shallow bed.
  const bank=town-bed<1.5?1.3*smooth((d-3)/4):16*clamp((d-7)/5)+clamp((d-12)/2)
  return Math.min(town,bed+bank)
}
const ground=worn(banks.map(({x,z})=>[x,z,5]),[
  ...sides.map(k=>[[k*17.5,-56],[k*17.5,56]] as const),
  [[-17.5,-54],[-34,-74],[-62,-88],[-88,-120]],[[-17.5,54],[-30,78],[-34,112],[-50,150]],[[17.5,-54],[34,-70],[70,-78],[120,-70]]],2.3)
export const site=place('jaren',93,'nine-crossings',140,20,chasm,(x,z)=>along(arm,x,z).d<8.5?'silt':ground(x,z),[
  view([-16,19.18,49],[0,14,-17],49),view([46,80,62],[0,9,0],56),view([1,2.25,19],[0,11,-14]),
],0,[-108,-205,108,124])
