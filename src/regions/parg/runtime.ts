import { live } from '../_kit-middle/live.ts'
import { kindle } from '../../render/extensions/fires.ts'
import { fire, light, together, type Puff } from '../pnath/flames.ts'

const pitch:Puff['ink']=[2.5,.80,.13]
export const attach=live([
  {kind:'noblewoman',action:'talk',path:[[-9,0,4]],count:2},
  {kind:'merchant',action:'walk',path:[[-6,0,11],[-4,0,-11],[7,0,-10],[8,0,4]]},
  {kind:'gardener',action:'stand',path:[[-5,0,22]]},
  {kind:'sailor',action:'stand',path:[[7,0,22]]},
],async rt=>{
  // Pitch burns in the iron baskets over the river gate.
  const baskets=[-20,-7.3,7.3,20]
  const flames=await light(rt,together(...baskets.map(x=>fire(x,7.70,24,2.3,pitch,'beacon'))))
  const lamps=kindle(rt.gpu,rt.site,baskets.map(x=>({at:[x,9.3,23.8],ink:0xff9a48,power:2.6,reach:31,flicker:1})))
  // It never grows lighter than dusk under the cloud of this wood.
  flames.level.value=.55
  return ()=>{lamps.put();flames.put()}
})
