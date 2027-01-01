import { flame, live } from '../_kit-wayside/live.ts'

export const attach=live({fires:[flame([-3.72,1.12,.91],0xff882b,9)],steam:[[-3.72,7.37,-2.62]],
  motion:{wheel:(g,t)=>g.rotation.y=t*.64}})
