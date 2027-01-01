import type { SiteDef } from '../../core/site.ts'
import { site as city } from '../serannian/site.ts'

export const site:SiteDef={
  id:'_ships',scene:null,frame:'surface',zone:'ground',radius:120,yaw:0,origin:[0,0,0],
  owns:{},anchors:{},must:[],realm:city.realm,light:{...city.light,time:{mode:'fixed',hour:8.7}},
  views:[
    {name:'sun-barge',eye:[45,7,8],target:[0,5,2],fov:34},
    {name:'swan',eye:[17,6,-38],target:[0,5,-5],fov:32},
    {name:'stern',eye:[-26,12,37],target:[0,4,4],fov:32},
    {name:'rail',eye:[1.9,2.1,-5.6],target:[.3,3,-16],fov:59},
    {name:'from-leng',eye:[127,8,103],target:[82,4,95],fov:37},
    {name:'harbour',eye:[-41,16,-73],target:[-51,5,-114],fov:41},
  ],
}
