import { flame, live } from '../_kit-wayside/live.ts'

export const attach=live({fires:[flame([-1.9,1.34,-3.63]),flame([1.9,1.34,-3.63])],motion:{
  beam:(g,t)=>g.rotation.z=.053+.024*Math.sin(t*1.2),
  full:(g,t)=>g.position.y=4.65*(.053+.024*Math.sin(t*1.2)),
  empty:(g,t)=>g.position.y=-4.65*(.053+.024*Math.sin(t*1.2)),
}})
