import { attachGarden } from '../../render/extensions/flora.ts'
import { live } from '../_kit-west/live.ts'
import { sides } from '../_kit-west/plan.ts'
import type { Group } from '../../life/data.ts'
import { night, type Ink, type Lamp } from '../_kit-west/night/index.ts'
import { awake, west } from '../_kit-west/night/windows.ts'
import { street } from './site.ts'

// Those who sat in the sun all day go to bed early. A clay lamp burns beside a few doors.
const clay:Ink=[1.95,.62,.12]
const lamps:Lamp[]=street.filter(({x,type},i)=>type!==4&&(Math.abs(x)===11||i%5===0)).map(({x,y,z,type},i)=>
  ({at:[x-Math.sign(x)*1.75,y+2.35,z+(type===1?5:4)+.42],hung:y+2.95,ink:clay,power:1.9,reach:8.5,size:.85,late:i%3?.5+.06*i:0}))
lamps.push({at:[0,8.5,-38],hung:9,ink:clay,power:3,reach:12,size:1.2})

const kinds=['merchant','woman-with-jar','gardener','noblewoman','sailor'] as const
// Old people sit in the sun on the benches before the houses, some of them two to a bench.
const elders=street.flatMap(({x,y,z,type},i)=>sides.flatMap((k):Group[]=>{
  if(type===4 || !((i+(k+1)/2)%3===0 || k===-Math.sign(x))) return []
  const bench=x+k*(type===2?3.28:2.74), front=z+(type===1?5:4)+.66
  return ((i+k)%2 ? [-.62,.66] : [.2*k]).map((off,j)=>({
    kind:kinds[(2*i+j+(k+1)/2)%kinds.length],action:'sit',path:[[bench+off,y,front]],yaw:.12*(j ? -1 : 1),old:true,
  }))
}))
export const attach=live([{kind:'woman-with-jar',action:'carry',path:[[14.7,-2,21]]},...elders],async rt=>{ attachGarden(rt); return night(rt,{lamps,panes:awake(west(street,'hip'),'sinara',{ink:clay,share:.85,rooms:.7})}) })
