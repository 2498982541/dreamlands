import { join, cut, oval, limb, mix, sat } from './stone.ts'
import { crownX, crownZ } from './mitres.ts'

const shelf=limb([23,357,150,19],[39,352,145,21],[57,341,129,19],[73,343,111,16],[80,357,92,12])
const bone=limb([45,411,126,19],[63,397,113,22],[77,377,83,16])
const ridge=limb([0,368,131,27],[0,429,212,28],[0,470,252,27])
const fold=limb([37,452,168,16],[48,438,146,18],[60,431,117,16])
const jaw=limb([0,477,77,47],[0,492,145,35],[0,518,222,30])
const scale=.435

// Work in the head sheet's pixels, down from the top, forward from the mitre axis.
export function heads(px:number,py:number,pz:number){
  const x=Math.abs(Math.abs(px)-crownX)/scale
  const z=(pz-crownZ)/scale, y=17+(733-py)/scale-9*sat(z/114)
  const cap=Math.sqrt(x*x+z*z)-41/scale
  if(y<307)return cap*scale
  let d=oval(x,y-386,z-23,96,130,109)
  d=join(d,oval(x,y-389,z-83,78,94,65),28)
  d=join(d,jaw(x*.85,y,z),19)

  const lips=oval(x-19,y-481-.27*(z-181),z-188,33,43,85)
  const snout=oval(x,y-444-.53*(z-181),z-181,41,49,85)
  d=join(d,snout,19)
  d=join(d,lips,9)
  d=join(d,ridge(x,y,z),18)
  d=join(d,bone(x,y,z),14)
  d=join(d,fold(x,y,z),13)
  d=join(d,shelf(x,y,z),7)
  const eye=oval(x-51+.26*(z-135),y-375+.33*(x-49),z-139,23,17,40)
  d=cut(d,eye,4)

  const nose=oval(x,y-471-.17*(z-270),z-272,35,26,26)
  d=join(d,nose,3)
  const nostril=oval(x-19-.26*(z-280),y-475+.34*(x-17),z-289,10,8,18)
  d=cut(d,nostril,3)
  const line=512+9*Math.sin((z-187)*.051)+.16*(x-28)
  const mouth=Math.max(Math.abs(y-line)-3.5,164-z,Math.min(30-x,248-z))
  d=cut(d,mouth,2.3)
  const split=Math.max(x-2.7,254-z,500-y,y-524)
  d=cut(d,split,2)
  return mix(cap,d,sat((y-307)/21))*scale
}
