import type { SiteDef } from '../../core/site.ts'
import { materials } from '../_kit-wayside/materials.ts'
import { approach, port, terrain, slope, lane, pew } from './plan.ts'

export const site:SiteDef={
  id:'kuranes-manor',...port,frame:'surface',zone:'ground',radius:119,terrain,scene:10,owns:{},
  anchors:{'library-entry':{position:[0,.54,3]},'library-exit':{position:[0,0,9]},'sea-window':{position:[9,.54,0]}},
  realm:{id:'impasto',inks:[0xffffff,0xfff7ec,0xf6f6ff],paper:0xecebdc,shadowFloor:.065},
  light:{name:'Cornwall',sky:true,sun:true,time:{mode:'clock'},direct:0xfff1db,ambient:0xbac9e4,horizon:0xc3dbea,hazeDistance:12000},
  matter:{'':materials,'foliage-':'plain','barrel-':'oak','crate-':'oak','bench-':'oak',ivy:'plain'},
  climate:{damp:.74,moss:.64,dust:.1,soot:.24},
  views:[approach,
    {name:'library',eye:[4,2.56,2],target:[11,2,-1],fov:62},
    {name:'fishing-village',eye:[29,slope(29)+2.5,lane(29)],target:[63,slope(63)+5,-11],fov:60},
    {name:'churchyard',eye:[71,pew+2,2],target:[59,pew+6,10],fov:60},
    {name:'steep-way',eye:[92,slope(92)+2.4,lane(92)],target:[53,slope(53)+6,-18],fov:62},
    {name:'gate',eye:[0,-3.1,38],target:[0,5,3],fov:59},
  ],
  must:[
    {evidence:'geometry',name:'trevor-towers',text:'面海的哥特式灰石庄园'},
    {evidence:'view',view:'library',text:'库拉尼斯独坐窗前'},
    {evidence:'view',view:'fishing-village',text:'海崖上的康沃尔渔村和教堂'},
  ],
}
