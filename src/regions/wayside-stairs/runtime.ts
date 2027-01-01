import { live, flame } from '../_kit-wayside/live.ts'
export const attach=live({fires:[flame([0,6.12,-3.76])],glass:.71,chime:{body:'chime',hz:[784,1047,1568]},
  motion:{glass:(cloud,t)=>cloud.position.set(.38*Math.sin(.51*t),.11*Math.sin(1.27*t),-.45*Math.cos(.51*t))}})
