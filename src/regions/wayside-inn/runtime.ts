import { flame, live } from '../_kit-wayside/live.ts'

export const attach=live({
  fires:[flame([0,5.37,-2.1],0xffaf4c,5),flame([0,1.48,-.76]),flame([3.85,.69,-3.58])],
  motion:{sign:(g,t)=>g.rotation.x=.23*Math.sin(t*1.76)},steam:[[3.87,8.92,-3.94]],
})
