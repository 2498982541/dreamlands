import { flame, live } from '../_kit-wayside/live.ts'

export const attach=live({fires:[flame([-5.71,2.03,0]),flame([5.71,2.03,0])],chime:{body:'chime',hz:[784,988,1175]},
  motion:{arbour:(g,t)=>{g.position.y=.16*Math.sin(.82*t);g.rotation.z=.039*Math.sin(.91*t)}}})
