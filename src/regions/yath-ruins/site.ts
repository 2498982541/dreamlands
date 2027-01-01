import type { SiteDef } from '../../core/site.ts'
import { court, origin, terrain } from './plan.ts'

export const site:SiteDef={
  id:'yath-ruins',scene:7,owns:{'yath-ruins':'temple'},frame:'surface',zone:'ground',origin,yaw:0,radius:238,terrain,
  anchors:{
    temple:{position:[0,court,0],landmark:'archway'},camp:{position:[-3,court,-8]},
    mouth:{position:[11,court,0]},bottom:{position:[40,1.1,0]},
  },
  look:'dark',climate:{damp:.64,moss:.38,dust:.46,soot:.17},
  matter:{'clay-brick':['mudBrick','mudBrick','sandstone'],archway:['mudBrick','mudBrick','trim'],
    'lost-courses':'mudBrick',sherds:'terracotta',descending:'flagstones',shore:'path',
    'webbed-prints':'blackMud',stand:'plain',fallen:'plain',rope:'canvas','loose-rope':'canvas'},
  realm:{id:'carved',inks:[0x1753b9,0x378bff,0x77d9ff],paper:0xe8f4ff,shadowFloor:.135},
  light:{name:'Cold clay',time:{mode:'clock'},sky:true,sun:true,direct:0xffdfaf,ambient:0x6787bd,horizon:0x7384b7,hazeDistance:4900},
  views:[
    {name:'the-camp',eye:[-6,9.7,5],target:[8,7,-3.9],fov:57},
    {name:'the-stair',eye:[8,8.6,.57],target:[22,5.9,0],fov:58},
    {name:'from-the-lake',eye:[-18,2.6,-45],target:[11,8,3],fov:48},
    {name:'by-the-pillar',eye:[-1,8.24,-1.67],target:[-5,7.5,-7],fov:57},
  ],
  must:[
    {evidence:'geometry',name:'clay-brick',text:'湖岸上倾圮的泥砖墙'},
    {evidence:'geometry',name:'archway',text:'古庙低矮的拱门'},
    {evidence:'geometry',name:'descending',text:'通向黑暗的台阶'},
    {evidence:'view',view:'by-the-pillar',text:'拴在断柱上的斑马'},
    {evidence:'geometry',name:'webbed-prints',text:'通向拱门的巨大蹼印'},
  ],
}
