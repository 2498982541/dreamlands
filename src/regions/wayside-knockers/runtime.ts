import { flame, live } from '../_kit-wayside/live.ts'

export const attach=live({fires:[flame([-1.5,2.1,-2.1]),flame([1.5,2.1,-2.1])],chime:{body:'iron',hz:[622,932,415]},
  motion:{toll:(g,t)=>g.rotation.x=-.84*Math.abs(Math.sin(t*1.47))}})
