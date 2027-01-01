import type { SiteDef } from '../../core/site.ts'
import { mappedPlace } from '../../routes/places.ts'

export const site: SiteDef = {
  id:'serannian',scene:11,owns:{ serannian:'sky-quay' },
  frame:'surface',zone:'clouds',origin:mappedPlace('serannian'),yaw:0,radius:276,
  anchors:{
    'sky-quay':{ position:[0,0,0],landmark:'sky-quay' },
    'wind-court':{ position:[0,24,-104] },
  },
  realm:{ id:'impasto',inks:[0xfffcff,0xffedf4,0xfff6ed],paper:0xffecdf,shadowFloor:.092 },
  light:{
    name:'West wind',time:{ mode:'fixed',hour:8.5 },sky:true,sun:true,
    direct:0xffedcf,ambient:0xafa1e2,horizon:0xc3ddff,hazeDistance:15000,
  },
  matter:{'sky-quay':'marble','wings-of-the-stair':'marble','upper-landing':'marble','lower-landing':'marble','west-quay':'marble'},
  views:[
    { name:'cloud-city-bearing',eye:[145,48,229],target:[0,32,-86],fov:34,
      reveal:{ target:'palace-of-the-west-wind',minShare:.0012 } },
    { name:'quayside',eye:[6,2.2,-11],target:[-3,16,-62],fov:61 },
    { name:'wind-court',eye:[-9,26,-112],target:[2,40,-147],fov:65 },
    { name:'world-of-men',eye:[-42.04,26.1,-105],target:[-102,-30,-75],fov:65 },
    { name:'sleepers',eye:[41,4,18],target:[57,-10,-29],fov:43 },
  ],
  must:[
    { text:'Pink marble on the sky coast',evidence:'geometry',name:'palace-of-the-west-wind' },
    { text:'The quays are in the clouds',evidence:'geometry',name:'sky-quay' },
    { text:'The land spread below',evidence:'view',view:'world-of-men' },
  ],
}
