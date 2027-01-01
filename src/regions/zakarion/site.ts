import type { SiteDef } from '../../core/site.ts'
import type { Stuff } from '../../render/matter.ts'
import { court, crown, front, level, port, quay, square, terrain } from './plan.ts'

// Numbered as in parts.ts.
const stuff:readonly Stuff[]=['plasterWarm',['sandstone',1.25],'trim',['copper',1.4],'oak','bronze','turquoise','plain','plain',['flagstones',1.25],
  'terracotta','plain','plain','plain','wool','limestone','plasterPale','plain','canvas']
export const site:SiteDef={
  id:'zakarion',scene:23,frame:'surface',zone:'ground',...port,radius:300,terrain,
  owns:{zakarion:'pools'},
  anchors:{
    pools:{position:[0,square,0],landmark:'rose'},
    pier:{position:[0,1.15,front+3]}, stair:{position:[0,quay,112]},
    library:{position:[0,crown,-84],landmark:'library-page'},
    gate:{position:[0,crown,court.wall+4]},
  },
  realm:{id:'impasto',inks:[0xfffaf0,0xfff3df,0xfff8f2],paper:0xf4e0b8,shadowFloor:.045},
  light:{name:'The last golden hour',sky:true,sun:true,time:{mode:'clock'},direct:0xffd79a,ambient:0xaeb0d6,horizon:0xf6c890,hazeDistance:1900},
  look:'bright',matter:{'':stuff,'foliage-':'plain'},climate:{damp:.3,moss:.16,dust:.35,soot:.22},
  views:[
    {name:'from-the-ship',eye:[-22,7,330],target:[-2,42,-60],fov:48,reveal:{target:'library-page',minShare:.004,hours:[17,18]}},
    {name:'pier',eye:[1,3.4,190],target:[0,30,-40],fov:62},
    {name:'quay',eye:[5,quay+3,124],target:[-1,18,40],fov:62},
    {name:'on-the-stair',eye:[2,level(1)+3.2,86],target:[-1,25,20],fov:62},
    {name:'pools',eye:[-9.5,square+2.6,33],target:[2,38,-90],fov:62},
    {name:'street',eye:[-29,square+2.5,27],target:[-29,square+5,-40],fov:62},
    {name:'terrace-street',eye:[-20,level(2)+2.6,75],target:[-100,level(2)+4,71],fov:62},
    {name:'second-stair',eye:[3,square+2.6,-41],target:[-1,54,-100],fov:62},
    {name:'nave',eye:[4,crown+3,-92],target:[-1,crown+5,-150],fov:62},
    {name:'readers',eye:[4.6,crown+2.2,-112],target:[-.6,crown+1,-126],fov:55},
    {name:'aisle',eye:[-18,crown+2.6,-104],target:[-26,crown+7,-146],fov:62},
    {name:'gate',eye:[2.6,crown+2.7,-153],target:[0,crown+3,court.wall],fov:62},
    {name:'back-to-sea',eye:[2,crown+3,-83],target:[0,square-6,60],fov:62},
    {name:'reading-court',eye:[78,square+2.6,-8],target:[98,square+1,-34],fov:62},
    {name:'from-the-hill',eye:[-150,78,-150],target:[10,30,0],fov:58},
  ],
  must:[
    {evidence:'geometry',name:'library-page',text:'A page of the great book, for ever half turned'},
    {evidence:'geometry',name:'papyrus-long',text:'The one yellowed papyrus under every hand, its last line missing'},
    {evidence:'view',view:'gate',text:'The small bronze gate in an ivied wall, shut'},
    {evidence:'view',view:'nave',text:'The dream-sages of old at their desks'},
  ],
}
