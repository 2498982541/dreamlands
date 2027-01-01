import type { SiteDef } from '../../core/site.ts'
import { aran, district, terrain } from './plan.ts'

export const site: SiteDef = {
  ...district('celephais',[-211,12,365],[0,48,-136]),
  terrain,
  anchors:{
    'bronze-gate-street':{ position:[0,23,-168] },
    'seaward-wall':{ position:[-88,35.46,-46.5] },
    'temple-terrace':{ position:[60,44,-123] },
    'temple-entry':{ position:[60,47.15,-136] },
    'temple-exit':{ position:[60,47.15,-141] },
    market:{ position:[0,23,-60] },
    'harbour-steps':{ position:[0,5,0], landmark:'harbour-steps' },
    'palace-garden-celephais':{ position:[-59,65,-299] },
    'bridge-middle':{ position:[-280,23,-86] },
    lighthouse:{ position:[111,7,130] },
    'aran-summit':{ position:aran, landmark:'ginkgo' },
  },
  owns:{ celephais:'harbour-steps', 'mt-aran':'aran-summit' },
  views:[
    { name:'harbour-approach', eye:[-211,12,365], target:[-94,57,-110], fov:33, reveal:{ target:'skyline', minShare:.00045 } },
    { name:'seaward-wall', eye:[-86,37.31,-46.5], target:[aran[0],382,aran[2]], fov:60, reveal:{ target:'ginkgo', minShare:.05 } },
    { name:'street-of-pillars', eye:[1.4,25.15,-128], target:[.1,27.76,-104], fov:49, reveal:{ target:'colonnade-6', minShare:.04 } },
    { name:'bridge', eye:[-325,18,32], target:[-272,14,-86], fov:42, reveal:{ target:'bridge-arch-60', minShare:.003 } },
    { name:'market', eye:[14,25.7,-48], target:[33,31,-73], fov:58, reveal:{ target:'fountain', minShare:.002 } },
    { name:'heights', eye:[146,90.4,-294], target:[-79,40,-37], fov:43, reveal:{ target:'gore', minShare:.0006 } },
    { name:'harbour-dusk', eye:[-85,8,60], target:[6,22,-15], fov:52, reveal:{ target:'wharf-20', minShare:.003 } },
    { name:'roofs', eye:[-59,86,-183], target:[70,71,-74], fov:44, reveal:{ target:'skyline', minShare:.003 } },
  ],
  must:[
    { text:'青铜大门', evidence:'geometry', name:'bronze-gate' },
    { text:'缟玛瑙立柱之街', evidence:'geometry', name:'onyx' },
    { text:'绿松石神殿', evidence:'geometry', name:'gore' },
    { text:'不变的青铜群像', evidence:'view', view:'heights' },
    { text:'阿阑山雪顶', evidence:'view', view:'seaward-wall' },
  ],
}
