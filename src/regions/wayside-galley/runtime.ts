import { flame, live } from '../_kit-wayside/live.ts'

export const attach=live({fires:[flame([-6.63,3.86,0]),flame([6.63,3.86,0])],motion:{
  sail:(g,t)=>g.rotation.x=.051*Math.sin(.71*t),
  port:(g,t)=>g.rotation.set(.084*Math.cos(t),.25*Math.sin(t),0),
  starboard:(g,t)=>g.rotation.set(-.084*Math.cos(t),-.25*Math.sin(t),0),
}})
