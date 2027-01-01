import { smooth } from '../../terrain/field.ts'
import type { SiteDef } from '../../core/site.ts'
import { forms, light, origin, realm, spur, walk, watch } from './range.ts'

export const site: SiteDef = {
  id:'sentinels', scene:19, owns:{ sentinels:'cairn' }, frame:'surface', zone:'ground',
  origin, yaw:0, radius:3680, realm, light,
  anchors:{ cairn:{ position:[0,0,0], landmark:'cairn' } },
  terrain:{
    bounds:[-192,-912,192,704], priority:19, feather:32,
    sample(x,z,h) {
      const landing=smooth((Math.hypot(x,z)-19)/35)
      const floor=h*landing
      const rise=spur(z)+.14-floor
      const deck=z<=0 ? 0 : z<60 ? rise : Math.max(0,rise)
      const height=floor+deck*smooth((31-Math.abs(x))/13)
      return {height,ground:'basalt',wetness:0,excluded:false}
    },
  },
  views:[
    { name:'sentinel-reveal', eye:[-1980,41,2080], target:[-380,607,-56], fov:55,
      reveal:{ target:watch,minShare:.009 } },
    { name:'sentinels-range', eye:[-960,-384,1220], target:[-844,121,0], fov:81 },
    { name:'sentinels-near', eye:[-110,-126,668], target:[-42,408,-300], fov:66 },
    { name:'sentinels-walking', eye:[-1020,496,-2910], target:[-905,1170,0], fov:47,
      reveal:{ target:walk,minShare:.004 } },
    { name:'cairn', eye:[6,1.67,-14.5], target:[1.2,2.98,0], fov:48 },
  ],
  must:[
    ...forms.map(name => ({ evidence:'geometry' as const, name, text:'Double-headed onyx carving with upraised right hand' })),
    { evidence:'view',view:'sentinels-range',text:'Only mountains in the waste' },
    { evidence:'sequence',events:['wing-rush','phosphorescence','flight'],text:'A sound before the clouds kindle and the birds rise' },
    { evidence:'view',view:'sentinel-reveal',text:'The half circle crowned with clouds' },
    { evidence:'view',view:'sentinels-near',text:'Shantaks rise from the laps' },
    { evidence:'geometry',name:'cairn',text:'A waiting shantak below the arc' },
    { evidence:'sequence',events:['turned-away','displaced'],text:'A watcher has changed place' },
    { evidence:'view',view:'sentinels-walking',text:'Mitred heads loping above the far ridge' },
  ],
}
