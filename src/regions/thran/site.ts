import type { SiteDef } from '../../core/site.ts'
import { stonework } from '../_kit-pearl/stone.ts'
import { polar } from '../_kit-west/plan.ts'
import { summer } from '../_kit-oukranos/plan.ts'
import { origin, quay, gate, terrain } from './plan.ts'

const river=summer('thran',244,'wall-alabaster',19.875)
export const site:SiteDef={
  ...river,origin,yaw:quay.yaw,terrain,
  look:'bright',light:{...river.light,hazeDistance:12700},
  climate:{damp:.39,moss:0,soot:.09,dust:.08,snow:0},
  matter:{
    '':stonework,'wall-alabaster':['alabaster',9.6],'streets-marble':['marble',1.24],
    'fountain-marble':['marble','turquoise','bronze'],'fountain-water':'plain',
    'bowl-marble':'trim','bench':'oak','barrel':'oak','crate':'oak','sacks':'canvas',
    'shore-':'granite','foliage-':'plain','relief':'meadow','offshore':'plain',
  },
  anchors:{
    thran:{position:[0,19.875,146],landmark:'wall-alabaster'},
    'southern-gate':{position:polar(209,gate*12,20)},
    'river-gate':{position:[0,20,209]},
    'marble-wharf':{position:[0,18.299,146+quay.distance-4.2]},
    'high-court':{position:[0,51,13]},
  },
  views:[
    {name:'thousand-spires',eye:[-396,38,82],target:[2,167,23],fov:56,reveal:{target:'wall-alabaster',minShare:.009}},
    {name:'river-gate',eye:[108,24,271],target:[-15,61,168],fov:63},
    {name:'tunnel',eye:[2,21.85,198],target:[-1,25,157],fov:62},
    {name:'courts',eye:[7,21.85,157],target:[-3,26,139],fov:62},
  ],
  must:[
    {text:'一百座城门',evidence:'count',names:['gate-alabaster'],count:100},
    {text:'两百座塔楼',evidence:'count',names:['turret-alabaster'],count:200},
    {text:'黄昏时千顶同燃',evidence:'count',names:['spire-gold','shoulder-gold','turret-gold'],count:1000},
    {text:'厚如隧道的城门',evidence:'view',view:'tunnel'},
    {text:'喷泉与曲街',evidence:'view',view:'courts'},
  ],
}
