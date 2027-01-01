import type { SiteDef } from '../../core/site.ts'
import type { Stuff } from '../../render/matter.ts'
import { brow, endless, home, landings, square, summit } from './plan.ts'

const house:readonly Stuff[]=['timber','brick',['shingles',1.2],'plain','granite','oak','plain','iron','slate','terracotta','plasterWarm']
const marble:readonly Stuff[]=['marble','trim','clayRoof','iron','plain','plain','plain','plain','bronze']
const earth:readonly Stuff[]=['meadow','strata']
export const site:SiteDef={
  id:'sunset-city',scene:23,frame:'sunset',zone:'ground',origin:[0,0,0],yaw:0,radius:900,
  owns:{'sunset-city':'heart'},
  anchors:{
    heart:{position:[0,60,0],landmark:'bridge-0'},
    terrace:{position:[0,summit,405]},
    square:{position:[0,square.y,110]},
    door:{position:[home.x,home.y,home.z]},
  },
  realm:{id:'sublime',inks:[0xffffff,0xfffaf0,0xfff6f2],paper:0xffe0b0,shadowFloor:.05},
  light:{name:'The last sun',sky:true,sun:true,time:{mode:'fixed',hour:17.65},
    direct:0xffd9a0,ambient:0xc6a9ba,horizon:0xffb272,hazeDistance:1500},
  look:'bright',
  matter:{
    'ground-hill':earth,'far-ground':earth,'ground-lanes':[['cobbles',1.15],'turf','granite'],
    'house-':house,'hill-':house,'tree-':['oakBark','plain'],home:house,'fence-':'timber',streets:[['cobbles',1.6],['flagstones',1.4],'granite'],footing:'sandstone',
    '':marble,'ivory-':'alabaster','slip-ivory':'alabaster','foliage-':'plain','bridge-':marble,
  },
  climate:{damp:.5,moss:.16,dust:.1,snow:0,soot:.12},
  // All ground here is masonry and authored hill. The common relief of the frame steps aside.
  terrain:{bounds:[-2047,-2047,2047,2047],priority:4,feather:0,sample:()=>({height:-400,ground:'stone',wetness:0,excluded:true})},
  views:[
    {name:'sunset-vision',eye:[1.6,summit+2.6,brow+9],target:[-3,summit-12,brow-60],fov:62,reveal:{target:'bridge-1',minShare:.002}},
    {name:'brow',eye:[2,summit+2,brow-3],target:[24,150,120],fov:62},
    {name:'towards-the-sun',eye:[-20,summit+2.2,brow+4],target:[-120,170,brow-200],fov:62},
    {name:'endless-stair',eye:[1.5,endless.top-9,brow-34],target:[-2,150,120],fov:62},
    {name:'back-up',eye:[2,endless.low+3,endless.to-8],target:[0,summit,brow],fov:62},
    {name:'first-terrace',eye:[13,landings[1].y+2.4,landings[1].to+5],target:[60,landings[1].y+1,landings[1].to+9],fov:62},
    {name:'second-landing',eye:[2,landings[2].y+3,landings[2].from-3],target:[14,130,40],fov:62},
    {name:'square',eye:[5,square.y+2.6,147],target:[-4,square.y,90],fov:62},
    {name:'gorge',eye:[-6,square.y+2.4,90],target:[-30,60,-60],fov:62},
    {name:'lane-foot',eye:[41,square.y+2.2,119],target:[66,square.y+3.6,111],fov:62},
    {name:'pleasant',eye:[88,square.y+7.5,93],target:[108,square.y+10,54],fov:62},
    {name:'gap',eye:[112,square.y+13.6,30],target:[60,square.y-6,-40],fov:62},
    {name:'myrtle',eye:[139,square.y+17,73],target:[147,square.y+20,34],fov:62},
    {name:'acorn',eye:[146,square.y+21,33],target:[112,square.y+11,36],fov:62},
    {name:'home',eye:[97,square.y+16.8,-24],target:[78,square.y+18.5,-57],fov:62},
    {name:'doorway',eye:[81,square.y+17.6,-52],target:[78.4,square.y+17.1,-58],fov:62},
    {name:'roofs',eye:[205,square.y+66,90],target:[60,square.y,-120],fov:58},
    {name:'river',eye:[-60,120,60],target:[-260,60,-600],fov:55},
    {name:'from-the-leap',eye:[0,560,650],target:[10,120,-100],fov:58},
  ],
  must:[
    {evidence:'geometry',name:'bridge-0',text:'Arched bridges of veined marble'},
    {evidence:'geometry',name:'fountain',text:'Silver-basined fountains'},
    {evidence:'geometry',name:'ivory-maiden',text:'Ivory statues in gleaming rows'},
    {evidence:'view',view:'roofs',text:'Tiers of red roofs and old peaked gables on the steep slope'},
    {evidence:'view',view:'pleasant',text:'Little lanes of grassy cobbles'},
  ],
}
