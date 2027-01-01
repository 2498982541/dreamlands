import { live, flame } from '../_kit-wayside/live.ts'
export const attach=live({fires:[flame([0,2.13,-.9])],motion:{
  'folded-wings':(g,t)=>{g.rotation.y=t*.39;g.position.y=.49*Math.sin(1.15*t)},
}})
