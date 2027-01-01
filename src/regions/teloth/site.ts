import { worn } from '../../terrain/grain.ts'
import { place,clamp,view,yards } from '../_kit-west/plan.ts'

export const blocks=[-30,-10,10,30].flatMap((z,j)=>[-30,-10,10,30].map((x,i)=>({
  x,y:0,z,a:j%2?Math.PI:0,type:(i+j)%2?0:2,
})))
export function level(x:number,z:number) {
  const cut=Math.min(4-Math.abs(x),z+16,-z)
  const outer=Math.max(Math.abs(x),Math.abs(z))
  return -3.5*clamp(cut)*clamp((-z-6)/5.5)+2.5*clamp((outer-43)/6)
}
const ground=worn(blocks.map(({x,z})=>[x,z,5.4]),[...[-40,-20,0,20,40].flatMap(t=>[[[t,-42],[t,42]],[[-42,t],[42,t]]] as const),
  [[0,40],[0,62],[7,84],[-2,120]],[[-40,0],[-66,5],[-90,-4]]],2.6)
export const site=place('teloth',55,'granite',99,37,level,ground,[
  view([0,4.61,54],[0,3,-15],37),view([53,72,59],[0,2,0]),view([.2,-1.66,-11.2],[.78,-1.92,-14.62],47),
])
site.matter={...yards,'':[['cyclopean',.34],'flagstones','timber','trim','plain'],flags:'flagstones'}
