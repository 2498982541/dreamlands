import { lomar } from '../olathoe/plan.ts'

export const site=lomar('daikos',122,'breach',[
  {name:'after-the-siege',eye:[-26,15.1,64],target:[2,7,0],fov:59},
  {name:'fallen',eye:[-87,51,94],target:[0,5,0],fov:46},
])
site.terrain={priority:14,bounds:[-97,-96,97,96],feather:39,
  sample:()=>({height:0,ground:'stone',wetness:0,excluded:false})}
