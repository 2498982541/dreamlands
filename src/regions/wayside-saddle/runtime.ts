import { flame, live } from '../_kit-wayside/live.ts'

export const attach=live({fires:[flame([-2.53,3.21,-1]),flame([2.53,3.21,-1])],
  motion:{stirrups:(g,t)=>g.rotation.z=.31*Math.sin(2.63*t)}})
