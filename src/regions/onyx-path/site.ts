import type { SiteDef } from '../../core/site.ts'
import { gate, join, last, light, origin, point, realm, roadPatch, saddle } from './track.ts'

export const site: SiteDef = {
  id:'onyx-path', scene:19, owns:{urg:'urg-gate'},
  frame:'surface',zone:'ground',origin,yaw:0,radius:680,realm,light,
  anchors:{
    'urg-gate':{position:point(gate),landmark:'gateposts'},
    'last-human-quarry':{position:point(last)},
    crest:{position:point(saddle)},
  },
  terrain:{bounds:[-215,join,578,710],priority:20,feather:0,
    sample(x,z,h) {
      const p = roadPatch(x,z,h)
      if (z>gate) p.height += (h-p.height)*Math.min(1,(z-gate)/66)
      return p
    }},
  views:[
    {name:'path-narrow',eye:point(72,-1.41,3.4),target:point(58,.54,1.09),fov:62},
    {name:'crest',eye:point(24,0,2.3),target:point(saddle,0,.12),fov:59},
    {name:'last-human-quarry',eye:point(last-1,-13.7,2.36),target:point(last-1,-19.3,.55),fov:53},
    {name:'urg-gate',eye:point(gate+12,0,3.3),target:point(gate-6,0,2.6),fov:52},
  ],
  must:[
    {evidence:'view',text:'A last strip of grey sky above the black path',view:'crest'},
    {evidence:'geometry',text:'The miners have left their tools',name:'picks'},
    {evidence:'geometry',text:'All tracks stop with the last cut',name:'tracks'},
    {evidence:'sequence',text:'The yak refuses the slope',events:['mounted','leading','balk']},
  ],
}
