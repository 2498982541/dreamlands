import { grey } from '../_kit-onyx/grey.ts'
import { streets } from '../_kit-onyx/slabs.ts'
import { quarryFork } from '../_kit-onyx/towns.ts'
import { live } from '../_kit-west/live.ts'

const z=32
export const attach=live([
  {kind:'merchant',action:'talk',count:3,path:[[-19,.08,z+14]]},
  {kind:'camel-driver',action:'stand',path:[[18,-.11,z+4]],yaw:-1.81},
  {kind:'yak',action:'stand',path:[[21,-.11,z+5]],yaw:1.63},
  {kind:'yak',action:'stand',path:[[24.4,-.11,z+5]],yaw:1.698},
  {kind:'sailor',action:'walk',path:[[-24,-.11,z+3],[-11,-.11,z+4],[-10,-.11,z-3],[-23,-.11,z-2]]},
],async rt=>{
  const [sky,floor]=await Promise.all([grey(rt,144),streets(rt,quarryFork,1)])
  return ()=>{sky();floor()}
})
