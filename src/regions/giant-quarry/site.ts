import type { SiteDef } from '../../core/site.ts'
import { end, height, join, light, lip, origin, point, realm, roadPatch, smooth } from '../onyx-path/track.ts'

export const site: SiteDef = {
  id:'giant-quarry', scene:19, owns:{'giant-quarry':'quarry-rim'},
  frame:'surface',zone:'ground',origin,yaw:0,radius:1240,realm,light,
  anchors:{
    'quarry-rim':{position:point(0),landmark:'delvings'},
    ledge:{position:point(-97)},
  },
  terrain:{bounds:[-1010,-1064,95,join],priority:21,feather:0,
    sample(x,z,h) {
      const road = roadPatch(x,z,h)
      const edge = Math.min(x+900,z-end)
      if (x<lip(z)) {
        // The western lip stands just 47 m south of lost-paths.
        const north=18+87*smooth((x+656)/244)
        const weight=smooth(1+Math.min((x+900)/105,(z-end)/north))
        road.height=h+(height(z)-6-h)*weight
        road.excluded=edge>=0
      } else if (z<end) road.height+=(h-road.height)*smooth((end-z)/110)
      // Turn west around the last cut, losing the ledge's height on the way to the plain.
      if (z<end) {
        const west=Math.max(0,-x), north=end-z
        const bend=102*smooth(west/153)
        const distance=Math.min(Math.hypot(x,Math.max(0,north-42)),Math.abs(north-bend-42)+Math.max(0,x))
        const weight=smooth((49-distance)/42)*smooth((north+1)/7)*smooth((520-west)/54)
        const grade=height(end)-.18-.46*west
        road.height+=(grade-road.height)*weight
      }
      return road
    }},
  views:[
    {name:'quarry-rim',eye:[2,15,-19],target:[-544,-236,-374],fov:66,
      reveal:{target:'delvings',minShare:.045}},
    {name:'ledge',eye:point(-90,.27,2.5),target:point(-102,-3,-2.5),fov:68},
    {name:'depth',eye:[-330,-128,-210],target:[-560,-262,-600],fov:58},
    {name:'from-the-air',eye:[-234,418,-114],target:[-448,-260,-414],fov:43},
  ],
  must:[
    {evidence:'geometry',text:'The enormous square scars',name:'delvings'},
    {evidence:'geometry',text:'A stair with steps taller than a man, broken off',name:'stair'},
    {evidence:'sound',text:'Something flutters deep underground',name:'wing'},
    {evidence:'sequence',text:'The yak cries out and bolts north',events:['cry','bolt','gone']},
    {evidence:'view',text:'The ground drops away on the left',view:'quarry-rim'},
  ],
}
