import { flame, live } from '../_kit-wayside/live.ts'

export const attach=live({fires:[flame([-3.85,2.55,0]),flame([3.85,2.55,0])],chime:{body:'glass',hz:[330,988]},
  motion:{east:(g,t)=>g.rotation.z=.068*Math.sin(t),west:(g,t)=>g.rotation.z=-.082*Math.sin(t+.62)}})
