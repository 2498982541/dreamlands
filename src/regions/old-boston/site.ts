import type { SiteDef } from '../../core/site.ts'
import type { Stuff } from '../../render/matter.ts'
import { site as dream } from '../sunset-city/site.ts'
import { site as place } from './plan.ts'

const house:readonly Stuff[]=['timber','brick',['shingles',1.2],'plain','granite','oak','plain','iron','slate','terracotta','plasterWarm']
export const site:SiteDef={
  ...dream,...place,scene:null,radius:760,owns:{},
  anchors:{bed:{position:[-.75,0,1.9]},window:{position:[0,1.4,-3.9]}},
  light:{...dream.light,name:'An evening at home',hazeDistance:1900,horizon:0xf2ac7c,ambient:0xa8a4bc,direct:0xffd2a0},
  matter:{'house-':house,'hill-':house,'tree-':['oakBark','plain'],'state-':['brick','trim','bronze','granite','plain','plain','plain'],
    room:['plasterWarm','oak','timber','plain','wool','canvas','plain','bronze','leather','wool'],
    ground:['cobbles','brick','meadow','path'],'':'trim'},
  climate:{damp:0,moss:0,dust:.12,snow:0,soot:.4},
  terrain:undefined,
  views:[
    {name:'waking',eye:[-.6,1.75,3.1],target:[.1,1.45,-4],fov:62},
    {name:'window',eye:[.4,1.7,-2.4],target:[-1.2,.2,-14],fov:62},
    {name:'dome',eye:[-.6,1.72,-2.9],target:[6,.1,-13],fov:62},
    {name:'room',eye:[.6,1.9,-3.4],target:[-.2,.9,4],fov:70},
    {name:'roofs',eye:[-14,8,-7],target:[4,-12,-90],fov:58},
  ],
  must:[{evidence:'view',view:'window',text:'Real roofs, the river and its bridge in the same last light'}],
}
