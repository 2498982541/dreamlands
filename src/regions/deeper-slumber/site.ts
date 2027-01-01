import type { SiteDef } from '../../core/site.ts'
import { gate } from '../../routes/threshold/way.ts'

export const site: SiteDef={
  id:'deeper-slumber',scene:1,owns:{'deeper-slumber':'gate'},frame:'threshold',zone:'ground',origin:gate,yaw:0,radius:62,
  realm:{ id:'carved',inks:[0x9a9c92,0x58d696,0xd8ffe8],paper:0xb9d6c6,shadowFloor:.03 },
  matter:{'':'granite',terrace:['granite',['flagstones',1.5]],gate:[['granite',1.6]],roots:'oakBark',rock:[['strata',2.2]],'hollow-inside':['oakBark','fungus','fungus'],'hollow-oak':'oakBark'},
  light:{ name:'Between sleep and dream',time:{mode:'fixed',hour:9},sky:false,sun:false,direct:0,ambient:0x60779b,horizon:0,hazeDistance:2450 },
  anchors:{ gate:{position:[0,0,0],landmark:'gate'} },
  views:[
    {name:'gate-ajar',eye:[3.2,3.1,-13],target:[0,8,14],fov:62},
    {name:'the-way-back',eye:[-2,3,12],target:[-16,14,-60],fov:55},
    {name:'last-stair',eye:[0,3,20],target:[6,-8,60],fov:58},
  ],
  must:[
    {evidence:'geometry',name:'gate',text:'The Gate of Deeper Slumber, its leaves ajar'},
    {evidence:'geometry',name:'steps',text:'Seven hundred steps between the cavern and the gate'},
  ],
}
