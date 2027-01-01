import { flame, live } from '../_kit-wayside/live.ts'

export const attach=live({fires:[flame([-5.71,2.95,.85]),flame([5.71,2.95,.85])],
  motion:{'silver-run':(g,t)=>g.position.set(.52*Math.cos(t),.27*Math.sin(t*1.7),.17*Math.cos(t*1.3))}})
