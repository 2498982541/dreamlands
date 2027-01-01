import { distances } from '../_kit-oukranos/live.ts'
import { live } from '../_kit-west/live.ts'
import { murmur } from '../../audio/scene.ts'

import { night, type Ink, type Lamp } from '../_kit-west/night/index.ts'

// Lanterns stand on the long bridge, now on the one parapet, now on the other, and twice in the river.
const wax:Ink=[1.7,.98,.40], a=Math.atan(.2)
const lamps:Lamp[]=[4,28,52,76,100,126].map((d,i)=>{
  const deck=65.63-4.55*d/132+3*Math.sin(Math.PI*d/132), side=i%2?-3.55:3.55
  const x=6+d*Math.cos(a)
  // The river falls three metres under the first two arches.
  return {water:x<80 ? 61.2-.0375*x : 58.2-.0205*(x-80),at:[x+side*Math.sin(a),deck+2.55,-1.2-d*Math.sin(a)+side*Math.cos(a)],foot:deck+1.1,ink:wax,power:2.8,reach:11,size:1.35,late:i%3===1?.75:0}
})
lamps.push({at:[-3.6,67.4,3.2],foot:65.5,ink:wax,power:2,reach:9})

export const attach=live([
  {kind:'gardener',action:'stand',path:[[2.4,65.5,2]],yaw:.9},
  {kind:'gull',action:'glide',count:3,path:[[-47,78,1],[35,75,7],[81,73,-35],[60,74,-56]]},
],async rt=>{
  const dark=night(rt,{lamps})
  const far=distances(rt,484,{'foliage-birch':474,'foliage-magnolia-tree':392,'foliage-poppy':32,'foliage-iris':32,'foliage-rose':47})
  const sound=await murmur(rt,'river',(x,z)=>.23*Math.max(0,1-Math.abs(z+.2*x)/68))
  return ()=>{dark();far();sound()}
})
