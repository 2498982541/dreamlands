import { flame, live } from '../_kit-wayside/live.ts'

export const attach=live({fires:[flame([0,1.68,-.51],0xffc356,7)],glass:.62,chime:{body:'glass',hz:[494,659]},
  motion:{glass:(g,t)=>g.rotation.y=.37*t}})
