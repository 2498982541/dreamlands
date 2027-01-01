import { drift,worn } from '../../terrain/grain.ts'
import { place,clamp,view } from '../_kit-west/plan.ts'
export const rows=[-37,-13,13,37]
export const hill=(_x:number,z:number)=>5*(clamp((-z-19)/11)-clamp((z-19)/11))
export const street=rows.flatMap((z,j)=>[-27,-10,10,27].map((x,i)=>({
  x,z,y:hill(x,z),a:0,type:(i+j)%4,
})))
street.push({x:0,z:-37,y:5,a:0,type:4})
// Trodden from door to door across each terrace. Grass holds out in the lee of the walls.
const front=(x:number,j:number)=>[x,rows[j]+(((x===-27?0:x===-10?1:x===10?2:3)+j)%4===1?5:4)+2.6] as const
const lanes=worn(street.map(({x,z})=>[x,z+2,4.6]),[[[0,-46],[0,60],[-6,84],[3,120]],[[-18.5,-46],[-18.5,48]],[[18.5,-46],[18.5,48]],
  ...rows.map((_,j)=>[-27,-10,10,27].map(x=>front(x,j)))],1.7)
// The land is stony here. Turf keeps to the hollows between the outcrops.
const ground=(x:number,z:number)=>{
  const kind=lanes(x,z)
  return kind==='meadow' && drift(x,z,13)*.6+drift(x,z,4)*.4<.47?'stone':kind
}
export const site=place('golthoth',86,'black-doors',105,30,hill,ground,[
  view([.8,-2.3,52],[0,4,-12],42),view([39,41,57],[0,2,0]),view([-7,1.91,23],[-10,1.49,17]),
],0,[-82,-88,82,92])
