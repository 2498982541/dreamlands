import { flame, live } from '../_kit-wayside/live.ts'
export const attach=live({fires:[flame([0,5.1,0],0xffaf35,11,10)],motion:{
  ecliptic:(g,t)=>g.rotation.set(.63,.19*t,.34*t),
  moon:(g,t)=>g.rotation.set(-.2*t,-.64,-.61*t),
  'light-sun':(g,t)=>g.rotation.z=t*.13,
}})
