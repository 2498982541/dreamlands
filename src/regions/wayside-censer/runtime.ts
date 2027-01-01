import { flame, live } from '../_kit-wayside/live.ts'

export const attach=live({fires:[flame([0,2.2,0],0xff952b,12,11)],chime:{body:'gong',hz:[131,196]},
  motion:{'light-rain':(g,t)=>g.rotation.y=t*.76}})
