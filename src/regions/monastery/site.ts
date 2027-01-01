import { mapToFrame } from '../../core/coordinates.ts'
import type { SiteDef } from '../../core/site.ts'
import { cloud, trail } from '../leng/site.ts'
import type { Point } from '../leng/stone.ts'

export const centre=-9, well=2.72, deck=.0625
export const altars=Array.from({length:6},(_,i)=>'altar-'+i)
export const trailhead:Point[]=[[73,-120],[21,-35],[17,-29],[8,-27],[-23,-27],[-28,-23],
  [-28,22],[-24,26],[-4,28],[2.71,31.44],[10,119]]
export const site:SiteDef={
  id:'monastery',frame:'surface',zone:'ground',scene:20,yaw:0,radius:187,
  owns:{monastery:'precinct'},origin:mapToFrame('surface',.588,.306,514),
  realm:{id:'carved',inks:[0x978f79,0xe4d9ba,0xf5e6ca],paper:0xc9bfa1,shadowFloor:.015},
  light:{...cloud,horizon:0x958c6e,hazeDistance:1630},
  anchors:{
    precinct:{position:[0,0,0],landmark:'windowless'},
    entrance:{position:[21,0,-22]},'fresco-corridor':{position:[21,deck,-6]},
    hall:{position:[centre,deck,9]},throne:{position:[centre,deck+.9,-8]},
    'leng-well-entry':{position:[-6,0,0]},'leng-slide-entry':{position:[6,0,0]},
  },
  terrain:{bounds:[-114,-114,114,114],priority:24,feather:47,
    sample(x,z) {
      const h=Math.max(0,Math.min(1,(Math.hypot(x-8,z)-38)/20))
      const road=trail(trailhead,x,z) || Math.abs(x-21)<3 && z>=-35 && z<=-21
      return {height:h*(.29*Math.sin(.34*x+.19*z)+.46*Math.cos(.26*z)),ground:road?'road':'snow',
        wetness:0,excluded:Math.hypot(x-centre,z)<4.4}
    }},
  views:[
    {name:'windowless-monastery',eye:[35,2.84,-60],target:[13,3.8,-17],fov:42,
      reveal:{target:'windowless',minShare:.008}},
    {name:'stones',eye:[64,8,-98],target:[4,2,0],fov:46},
    {name:'lintel',eye:[18,2.1,-30],target:[21.45,2,-20],fov:57},
    {name:'annals',eye:[15.1,1.94,-13.4],target:[13.5,2,-18],fov:63},
    {name:'galleys',eye:[35.2,1.84,-13.7],target:[35.9,2.1,-18],fov:64},
    {name:'lions',eye:[22,1.85,14.7],target:[20.7,2,17.8],fov:62},
    {name:'last-panel',eye:[-7.6,1.9,15],target:[-11.8,2,15],fov:56},
    {name:'six-altars',eye:[-9,3.68,9.8],target:[-9,1.82,-3.6],fov:64},
    {name:'flute',eye:[-6.8,2.24,-2.7],target:[-9,2.38,-8.1],fov:43},
    {name:'mask',eye:[-10.55,3,-4.96],target:[-9,2.79,-7.8],fov:42},
    {name:'slide',eye:[6,2,-4],target:[6,1,3],fov:54},
  ],
  must:[
    {evidence:'view',view:'windowless-monastery',text:'A single low arch in a blind wall, ringed by standing stones'},
    {evidence:'view',view:'annals',text:'The spider wars in the traveller’s lamplight'},
    {evidence:'view',view:'galleys',text:'The galleys and the slavery of Leng'},
    {evidence:'view',view:'lions',text:'Sarkomand before the ruin'},
    {evidence:'view',view:'last-panel',text:'The traveller enters the very same monastery'},
    {evidence:'geometry',name:'well',text:'A shaft under the dome'},
    {evidence:'count',names:altars,count:6,text:'Stained stone altars'},
    {evidence:'view',view:'flute',text:'Five steps up to the priest, figured yellow silk and carved ivory'},
    {evidence:'sequence',events:['turn','mask','extinguished','slide'],text:'A glimpse of grey beneath the lifted silk'},
  ],
}
