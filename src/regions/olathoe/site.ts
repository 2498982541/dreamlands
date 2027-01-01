import type { SiteDef } from '../../core/site.ts'
import { lomar, terrain, tower } from './plan.ts'

const city=lomar('olathoe',458,'forum',[
  {name:'sarkis',eye:[3,2.35,275],target:[17,88,0],fov:71,reveal:{target:'gatehouses',minShare:.0007}},
  {name:'fathers',eye:[-7,2.2,18.8],target:[-13,5.8,12],fov:62},
  {name:'voices',eye:[3.6,1.96,13],target:[-4,4.7,-9],fov:51},
  {name:'thapnen',eye:[-28,2,39],target:[-44,21,72],fov:69},
  {name:'watch',eye:[-40.7,42,65.6],target:[-4,52,-62],fov:63},
  {name:'polaris',eye:[-44,41.4,72],target:[-44,60,69],fov:66},
  {name:'forgetfulness',eye:[-9,2,28],target:[-15,4,0],fov:65},
  {name:'high-road',eye:[164,89,219],target:[-9,15,15],fov:51},
])
export const site:SiteDef={
  ...city,terrain,
  anchors:{...city.anchors,'thapnen-entry':{position:[-29,0,83]},'thapnen-platform':{position:tower},
    'south-gate':{position:[0,0,102]},'north-pass':{position:[-33,0,-102]}},
  must:[
    {text:'萨基斯高原上的大理石城',evidence:'view',view:'sarkis'},
    {text:'雕着庄严长须人像的石柱',evidence:'geometry',name:'fathers'},
    {text:'广场上的交谈',evidence:'view',view:'voices'},
    {text:'撒彭嫩瞭望塔',evidence:'geometry',name:'thapnen'},
    {text:'北极星在天顶闪烁',evidence:'view',view:'polaris'},
    {text:'弦月与永不落下的毕宿五',evidence:'view',view:'watch'},
    {text:'山口的火把',evidence:'geometry',name:'inutos'},
    {text:'千万年的冰雪',evidence:'sequence',events:['slumber','ice','slumber','olathoe']},
  ],
}
