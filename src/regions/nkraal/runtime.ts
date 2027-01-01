import { effect,light,live } from '../_kit-middle/live.ts'

export const attach=live([
  {kind:'woman-with-jar',action:'stand',path:[[6,0,2]],yaw:-1.83},
  {kind:'child',action:'sweep',path:[[-7.5,0,6]],yaw:.8},
],async rt=>{
  const lamp=await effect(rt,'open-door',light(4.2))
  const rays=await effect(rt,'lamp-shaft',light(1.6,'p.y+=.11*(p.y-4.22)*sin(.06*uTime+p.x*3.);',.094))
  return ()=>{lamp.removeFromParent();rays.removeFromParent()}
})
