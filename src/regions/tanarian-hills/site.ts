import { fromHills } from '../kuranes-manor/plan.ts'
import type { SiteDef } from '../../core/site.ts'
import type { Stuff } from '../../render/matter.ts'
import { gates, pin, port, rain, terrain, trail } from './plan.ts'

const at=(i:number,up=0):[number,number,number]=>[trail[i][0],trail[i][2]+up,trail[i][1]]
const stuff:readonly Stuff[]=[['granite',1.3],'trim','limestone','dryStone','oak','thatch','bronze','plain','slate']
export const site:SiteDef={
  id:'tanarian-hills',scene:10,frame:'surface',zone:'ground',...port,radius:45,terrain,
  owns:{'tanarian-hills':'halt'},
  anchors:{
    halt:{position:pin,landmark:'cairn'},
    road:{position:at(0)}, crest:{position:at(14)}, rain:{position:[rain.x,rain.y,rain.z]},
  },
  realm:{id:'impasto',inks:[0xffffff,0xfff8ea,0xf6f6ff],paper:0xe6ecd8,shadowFloor:.045},
  light:{name:'Warm wind',sky:true,sun:true,time:{mode:'clock'},direct:0xfff0cf,ambient:0xa9bfe0,horizon:0xb9d8ea,hazeDistance:3600},
  look:'bright',matter:{'':stuff,'foliage-':'plain'},climate:{damp:.35,moss:.55,dust:.15,soot:.12},
  views:[
    {name:'ridge',eye:at(6,3),target:[gates[0].x,gates[0].y+4,gates[0].z],fov:62},
    {name:'gates',eye:at(10,3),target:[gates[1].x,gates[1].y+4,gates[1].z],fov:62},
    {name:'night',eye:at(15,3),target:[gates[2].x,gates[2].y+4,gates[2].z],fov:62},
    {name:'noon',eye:at(19,3),target:[gates[3].x,gates[3].y+4,gates[3].z],fov:62},
    {name:'rain',eye:[rain.x+9*Math.sin(rain.yaw),rain.y+2.6,rain.z+9*Math.cos(rain.yaw)],target:[rain.x,rain.y+3,rain.z],fov:62},
    fromHills(port),
  ],
  must:[
    {evidence:'geometry',name:'frames',text:'Doorframes without a house on the crest of the hills'},
    {evidence:'geometry',name:'hours',text:'In each of them the light of another hour'},
    {evidence:'view',view:'rain',text:'A forbidden way into the waking world, seen through wet glass'},
  ],
}
