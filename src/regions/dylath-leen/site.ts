import type { SiteDef } from '../../core/site.ts'
import { berth, level, lighthouse, lookout, market, moleTop, port, quay, summit, terrain } from './plan.ts'

export const site:SiteDef={
  id:'dylath-leen', scene:5, frame:'surface', zone:'ground', ...port, radius:350,
  owns:{ 'dylath-leen':'gate' },
  anchors:{
    gate:{ position:[0,level(0),0], landmark:'gate' },
    'main-street':{ position:[0,level(70),70] },
    'sea-taverns':{ position:[-46,level(112),112] },
    market:{ position:[market.x,level(market.z),market.z] },
    quay:{ position:[0,quay,160] },
    lookout:{ position:[lookout.x,summit,lookout.z] },
    lighthouse:{ position:[lighthouse.x,moleTop,lighthouse.z-8] },
  },
  terrain,
  realm:{ id:'carved', inks:[0xb9c0bc,0xece4d2], paper:0xd9d6cc, shadowFloor:.02 },
  climate:{ damp:.95, moss:.30, dust:0, snow:0, soot:.7 },
  light:{ name:'Smoke of Dylath-Leen', sky:true, sun:true, direct:0, ambient:0x39465a, horizon:0x7f8b8d,
    hazeDistance:1250, time:{ mode:'clock' } },
  views:[
    { name:'gate', eye:[0,12.9,-9], target:[0,4.6,berth], fov:46,reveal:{target:'rock-3-1',minShare:.004} },
    { name:'main-street', eye:[-2.6,9.2,52], target:[1,5,berth], fov:52 },
    { name:'sea-taverns', eye:[-43.6,4.05,128], target:[-50,3.9,121.5], fov:62 },
    { name:'market', eye:[52,11.3,27], target:[71,10,45], fov:60 },
    { name:'quay', eye:[-26,3.4,170], target:[10,4,232], fov:58,reveal:{target:'traveller/black-galley',minShare:.003} },
    { name:'lookout', eye:[-83.5,summit+2,106.5], target:[-10,2,215], fov:62 },
    { name:'mole', eye:[-104,5.2,214], target:[-84,20,300], fov:56 },
  ],
  must:[
    { evidence:'geometry', name:'gate', text:'Thin angular towers of basalt' },
    { evidence:'geometry', name:'taverns', text:'Many dismal sea-taverns near the wharves' },
    { evidence:'geometry', name:'lighthouse', text:'The basalt mole and the tall lighthouse' },
    { evidence:'view', view:'gate', text:'The black galley with its red ports at the end of the street' },
    { evidence:'view', view:'market', text:'Butchers and grocers keep far away from the black ship' },
  ],
}
