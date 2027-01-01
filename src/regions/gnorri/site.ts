import type { SiteDef } from '../../core/site.ts'
import { clamp, mix, smooth } from '../../terrain/field.ts'
import { basin, heart, pier, realm, twilight } from '../ilek-vad/plan.ts'

export const site:SiteDef={
  id:'gnorri',scene:12,frame:'surface',zone:'ground',radius:335,...basin,realm,light:twilight,
  owns:{gnorri:'maze'},
  anchors:{
    maze:{position:heart,landmark:'labyrinth'},
    landing:{position:[165,pier,-75]},
    centre:{position:[-116,4.4,78]},
    watch:{position:[-116,4.4,32]},
  },
  terrain:{
    bounds:[-312,-242,230,231],priority:19,feather:39,
    sample(x,z,base) {
      const d=Math.hypot((x+59)*.69,z-9)
      const bank=-35-3*smooth((d-98)/37)+1.7*Math.sin(x*.05)*smooth((d-105)/38)
      const h=mix(bank,Math.min(base,-12),smooth((d-130)/46))
      return {height:h,ground:'silt',wetness:clamp(1-h),excluded:false}
    },
  },
  views:[
    {name:'labyrinths',eye:[-36,-3,10],target:[-119,-19,80],fov:53},
    {name:'builders',eye:[-153,-8,6],target:[-162,-9.1,1],fov:40},
    {name:'through-glass',eye:[-116,8,35],target:[-116,-19,49],fov:63},
    {name:'new-passage',eye:[-113,-2,27],target:[-108,-9,14],fov:49},
  ],
  must:[
    {text:'水下有灯的迷宫',evidence:'geometry',name:'labyrinth'},
    {text:'长须生鳍的格罗林人',evidence:'view',view:'builders'},
    {text:'迷宫每天多一条路',evidence:'sequence',events:['new-passage']},
  ],
}
