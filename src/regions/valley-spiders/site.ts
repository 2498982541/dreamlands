import { mapToFrame } from '../../core/coordinates.ts'
import type { SiteDef } from '../../core/site.ts'
import { cloud, ochre } from '../leng/site.ts'

export const site:SiteDef={
  id:'valley-spiders',frame:'surface',zone:'ground',scene:20,yaw:0,radius:204,
  origin:mapToFrame('surface',.5565,.2955,493.75),owns:{'valley-spiders':'web'},
  realm:{...ochre,inks:[0x977f75,0xc5b599,0xd8b974]},light:{...cloud,horizon:0xafa07b},
  anchors:{web:{position:[0,0,0],landmark:'spinner'}},
  terrain:{bounds:[-72,-86,75,100],priority:23,feather:33,
    sample(x,z) {
      const r=Math.max(0,Math.abs(x)-12)
      return {height:r*r*.011+.42*Math.sin(.18*z)*Math.sin(.1*x)*Math.min(1,r/8),ground:'stone',wetness:0,excluded:false}
    }},
  views:[
    {name:'web',eye:[16,3.4,41],target:[-5,8,-5],fov:53},
    {name:'under-web',eye:[3,2,13],target:[-6,7,-6],fov:60},
    {name:'spider',eye:[-1,1.94,4],target:[-5,2.94,-6],fov:53},
  ],
  must:[{evidence:'geometry',name:'spinner',text:'A bloated purple spider in the neighbouring valley'},
    {evidence:'view',view:'web',text:'Webs between the crags'}],
}
