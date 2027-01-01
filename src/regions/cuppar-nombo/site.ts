import { mix,smooth } from '../../terrain/field.ts'
import { drift } from '../../terrain/grain.ts'
import { place,view } from '../_kit-west/plan.ts'
export const grove=[[11,7,5],[-13,7,6],[14,-12,7],[-6,-16,4],[-24,-5,8],[26,2,4],
  [18,24,8],[-4,27,5],[-26,17,6],[1,-37,9],[28,-27,7],[-22,-30,6]]
export const site=place('cuppar-nombo',65.25,'drowned',119,41,
  (x,z,base)=>mix(Math.max(0,Math.hypot(x,z)-51)*.24,base,smooth((Math.hypot(x,z)-60)/40)),
  // Mud up to where the brine once stood, then the land of the hills.
  (x,z)=>Math.hypot(x,z)<58+16*drift(x,z,13)+7*drift(x,z,4)?'silt':'stone',[
    view([2,2.2,36],[0,6,-8],53),view([-31,51,52],[0,3,-5]),view([7.11,6.61,8.32],[10.24,6.19,6.62]),
  ])
