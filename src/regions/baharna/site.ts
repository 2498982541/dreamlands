import type { SiteDef } from '../../core/site.ts'
import { matters } from '../_kit-baharna/matters.ts'
import { level, pier, port, quay, terrain } from './plan.ts'

export const site:SiteDef={
  id:'baharna',scene:7,owns:{baharna:'stair-street'},frame:'surface',zone:'ground',...port,radius:322,terrain,
  anchors:{
    'stair-street':{position:[0,level(3),0],landmark:'stair-street'},
    pier:{position:[0,1.15,pier-5]},porphyry:{position:[0,quay,131]},
    'tavern-entry':{position:[37,level(2),69]},'tavern-exit':{position:[37,level(2),63]},
    'landward-gate':{position:[-98,quay,130]},
    garden:{position:[-23,level(5),-51]},summit:{position:[0,level(6),-116]},
    thon:{position:[83,1.49,280]},thal:{position:[-99,1.49,237]},
    granite:{position:[-26,quay,122]},yath:{position:[-145,quay,24]},
  },
  realm:{id:'impasto',inks:[0xfff7ee,0xf9f2ff,0xffefe4],paper:0xf6dcce,shadowFloor:.044},
  light:{name:'Porphyry',time:{mode:'clock'},sky:true,sun:true,direct:0xffebc8,ambient:0x9d9ad2,horizon:0x9cd2fa,hazeDistance:1780},
  matter:{'':matters},climate:{damp:.75,moss:.7,dust:.2,soot:.55},
  views:[
    {name:'between-stars',eye:[-3,6,444],target:[-4,43,51],fov:36,reveal:{target:'houses',minShare:.01,hours:[17,6]}},
    {name:'wharves',eye:[0,3.2,184],target:[-14,21,88],fov:55},
    {name:'bridges',eye:[2.6,3,131],target:[-3,18,97],fov:61},
    {name:'granite',eye:[-24,3,143],target:[-36,6,115],fov:52},
    {name:'tunnel',eye:[-26,3.15,100],target:[-35,4,71],fov:59},
    {name:'tavern',eye:[45,25.1,80],target:[37,26,61],fov:57},
    {name:'garden',eye:[-22,58.1,-65],target:[-17,43,33],fov:57},
    {name:'moles',eye:[-26,5,142],target:[-3,13,237],fov:65},
    {name:'gate',eye:[-79,3,140],target:[-106,5,129],fov:53},
  ],
  must:[
    {text:'斑岩码头，巨大的石头梯台与台阶街道',evidence:'geometry',name:'stair-street'},
    {text:'房屋与天桥横跨街道',evidence:'view',view:'bridges'},
    {text:'花岗岩闸门和通往亚斯湖的运河隧道',evidence:'geometry',name:'granite-gates'},
    {text:'索恩与索尔',evidence:'count',names:['thon','thal'],count:2},
    {text:'万家灯火与星光倒映港湾',evidence:'view',view:'between-stars'},
    {text:'古老的酒馆',evidence:'view',view:'tavern'},
  ],
}
