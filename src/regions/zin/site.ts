import { below, dim, mouth, patch } from '../pnath/plan.ts'
import { drift } from '../../terrain/grain.ts'
import { smooth } from '../../terrain/field.ts'

export const site=below('zin',mouth,330,'vault-limestone',dim,[
  {name:'mouth',eye:[-6,2.16,42],target:[0,9,-13],fov:61},
  {name:'yellow-eyes',eye:[0,2,-10],target:[-2,2,-26],fov:54},
],460)
// Silt that water left in tongues, banked against the walls, with a trodden hollow down the middle.
export function silt(x:number,z:number) {
  const away=smooth((Math.abs(x+4*Math.sin(z*.043))-3)/13)
  return away*(.9*drift(x,z,19)+.42*drift(x+.6*z,z,6.5)+.16*drift(x,z,2.4)-.45)+.10*drift(x,z,3.1)-.05
}
site.realm={...dim,paper:0x3d443a} // outlines take the light of the rot, not of a sky
site.terrain=patch(site,[-326,-272,254,226],114,(x,z)=>silt(x,z)*(1-smooth((Math.hypot(x,z)-120)/60)))
site.must=[
  {evidence:'geometry',name:'vault-limestone',text:'The mouth of a cavern at the foot of the cliff'},
  {evidence:'sequence',events:['eyes','more-eyes'],text:'One pair of yellow-red eyes, then another'},
]
