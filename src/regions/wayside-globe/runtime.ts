import { flame, live } from '../_kit-wayside/live.ts'

export const attach=live({fires:[flame([0,4.21,1.3],0xfac787,8,8)],glass:.19,
  motion:{'light-frost':(g,t)=>g.rotation.y=-.21*t}})
