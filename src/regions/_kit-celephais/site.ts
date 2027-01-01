import type { SiteDef, View } from '../../core/site.ts'

const views: View[] = [
  { name: 'street', eye: [-.69,2.41,20.93], target: [-1.31,7.15,-12], fov: 49 },
  { name: 'walls', eye: [175,8,65], target: [157,11.2,0], fov: 40 },
  { name: 'houses', eye: [-131,11,65], target: [-134,7.65,3], fov: 46 },
  { name: 'minarets', eye: [-20,20,-163], target: [-24,34,-277], fov: 38 },
  { name: 'harbour', eye: [23,13.8,-58], target: [-1,10.5,-134], fov: 49 },
  { name: 'palace', eye: [340,11,102], target: [326,25,0], fov: 39 },
  { name: 'props', eye: [126,4.05,118], target: [120,1.98,102], fov: 41 },
]

export const site: SiteDef = {
  id: '_kit-celephais', scene: null, owns: {},
  anchors: Object.fromEntries(views.map(v => [v.name,{position:v.eye}])),
  frame: 'surface', zone:'ground', origin:[0,48,0], yaw:-.39, radius:470,
  realm:{id:'impasto',inks:[0xfffaff,0xfffdfa,0xf8fcff],paper:0xffe8c5,shadowFloor:.046},
  light:{
    name:'Nacre', time:{mode:'fixed',hour:15.46}, sky:true, sun:true,
    direct:0xffedca, ambient:0x8994cb, horizon:0xaddfff, hazeDistance:1040,
  },
  views, must:[],
}
