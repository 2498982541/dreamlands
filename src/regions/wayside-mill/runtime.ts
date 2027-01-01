import { flame, live } from '../_kit-wayside/live.ts'

export const attach=live({fires:[flame([-1.56,2.01,2.84]),flame([0,5.8,2.2],0xffc04b,1.4)],
  motion:{
    sails:(g,t)=>g.rotation.z=t*.45,
    counter:(g,t)=>g.rotation.z=-t*.71,
  },
})
