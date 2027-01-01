import type { SiteDef } from '../../core/site.ts'
import { light, realm, waste } from '../sentinels/range.ts'

export const site: SiteDef = {
  id:'rock-desert', scene:19, owns:{ 'rock-desert':'lost-paths' }, frame:'surface', zone:'ground',
  origin:waste, yaw:0, radius:1270, realm, light:{...light},
  anchors:{ 'lost-paths':{ position:[0,0,0], landmark:'split-stone' } },
  terrain:{
    bounds:[-96,-96,96,22], priority:18, feather:18,
    sample:() => ({ height:0, ground:'sand', wetness:0, excluded:false }),
  },
  views:[{ name:'lost-paths',eye:[7,2.8,18],target:[-7,8,-14],fov:52 }],
  must:[
    { text:'Black sand and spectral rocks',evidence:'view',view:'lost-paths' },
    { text:'Clopping from behind, falling silent when the traveller stops',evidence:'sound',name:'clopping' },
  ],
}
