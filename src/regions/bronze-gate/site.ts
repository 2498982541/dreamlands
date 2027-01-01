import type { SiteDef } from '../../core/site.ts'
import { rough } from '../sunset-city/plan.ts'
import { floor, gate, middle, origin, wide } from './plan.ts'

export const site:SiteDef={
  id:'bronze-gate',scene:23,frame:'surface',zone:'ground',origin,yaw:0,radius:190,
  owns:{'bronze-gate':'gate'},
  anchors:{gate:{position:[0,0,0],landmark:'gate-leaf'},'golden-valley':{position:[middle(-95),floor(middle(-95),-95),-95]},wall:{position:[0,0,-14]}},
  realm:{id:'sublime',inks:[0xffffff,0xfff6e4,0xfffaf0],paper:0xffedc0,shadowFloor:.05},
  light:{name:'Spectral half-light',time:{mode:'clock'},sky:true,sun:true,direct:0xffdc96,ambient:0xe0cfa2,horizon:0xd6ccb4,hazeDistance:2600},
  look:'bright',
  matter:{'wall-':['cyclopean','lichenMarble'],'stone-':'lichenMarble','gate-':'bronze','tree-':['oakBark','plain'],'vine-':'plain','leaves-':'plain','foliage-':'plain'},
  climate:{damp:.9,moss:.95,dust:0,snow:0,soot:.35},
  terrain:{bounds:[-112,-268,112,34],priority:31,feather:30,sample(x,z,h) {
    const d=Math.abs(x-middle(z)),w=wide(z),grove=z>-120&&d<w+8
    const y=z>gate.deep-1 ? Math.min(floor(x,z),h+30) : floor(x,z)
    // Beyond this line the woods of the world would grow on forest ground.
    const track=d<1.7+.7*rough(x,z,9)&&z<-14&&z>-160
    return {height:y,ground:d>w+17&&rough(x,z,11)>.1?'stone':track?'forest':z>-160&&d<w+17&&rough(x,z,8)>(grove?-.7:-.35)?'forest':'meadow',wetness:grove?.55:.2,excluded:false}
  }},
  views:[
    {name:'golden-valley',eye:[middle(-215)+3,floor(middle(-215)+3,-215)+2.4,-215],target:[middle(-120),4,-120],fov:62},
    {name:'groves',eye:[middle(-112),floor(middle(-112),-112)+2.2,-112],target:[middle(-60),3,-60],fov:62},
    {name:'buried-temple',eye:[middle(-78)-2,floor(middle(-78)-2,-78)+2,-78],target:[middle(-62)+9,1,-60],fov:62},
    {name:'the-wall',eye:[middle(-44),floor(middle(-44),-44)+2.3,-44],target:[0,7,0],fov:62,reveal:{target:'wall-antique',minShare:.03}},
    {name:'little-gate',eye:[1.4,2.1,-8.4],target:[0,1.7,0],fov:62},
    {name:'above',eye:[60,74,-170],target:[0,0,-50],fov:58},
  ],
  must:[
    {evidence:'geometry',name:'gate-leaf',text:'A little gate of bronze, ajar'},
    {evidence:'geometry',name:'vine-curtain',text:'A mighty wall green with antique vines'},
    {evidence:'view',view:'buried-temple',text:'Mould-stained stones of buried temples between twisted trees'},
  ],
}
