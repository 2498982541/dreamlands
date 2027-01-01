import type { SiteDef } from '../../core/site.ts'
import { mnar, ruins } from '../sarnath/plan.ts'

export const site:SiteDef={
  ...mnar,id:'ib',origin:ruins,radius:72,
  owns:{ib:'monoliths'},anchors:{monoliths:{position:[0,0,0],landmark:'worn-stones'}},
  views:[
    {name:'ib',eye:[-5,2,-18],target:[-4,2.9,0],fov:55},
    {name:'cast-down',eye:[3,2,3],target:[-11,.8,0],fov:54},
  ],
  must:[{text:'古城遗下的灰色巨石',evidence:'geometry',name:'worn-stones'}],
}
