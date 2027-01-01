import { flame, live } from '../_kit-wayside/live.ts'

export const attach=live({fires:[flame([-1.79,2.07,.34]),flame([1.79,2.07,.34])],chime:{body:'bell',hz:[147,294,440]},
  motion:{
    'great-bell':(g,t)=>g.rotation.x=.42*Math.sin(1.43*t),
    ebb:(g,t)=>g.position.y=.21*Math.sin(t),
    flood:(g,t)=>g.position.y=.26*Math.sin(t+.91),
    swell:(g,t)=>g.position.y=.19*Math.sin(t-1.32),
  }})
