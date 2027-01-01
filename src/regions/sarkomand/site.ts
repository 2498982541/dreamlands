import type { SiteDef } from '../../core/site.ts'
import { mapToFrame } from '../../core/coordinates.ts'
import { clamp, mix, smooth } from '../../terrain/field.ts'
import { docks } from '../../terrain/decks.ts'

export const origin=mapToFrame('surface',.59,.3387,13)
const dock=docks.get('sarkomand')!
export const wharf=Math.atan2(dock.x-origin[0]+7,dock.z-origin[2])
export const quay=Math.hypot(dock.x-origin[0]+7,dock.z-origin[2])
export const streets=[
  [wharf,92],[-Math.PI/2,80],[-2.31,96],[2.66,82],[1.51,98],[.28,88],
] as const
export const gate=(i:number)=>'architecture-trim-sphinx-'+i
export const centre=-7
export const lions='architecture-granite-lions'
export const rim='architecture-polishedOnyx'
export const rise=6.125

export function court(r:number,a:number) {
  const bank=rise*clamp((r-27)/18)
  const side=r*Math.sin(a-wharf),along=r*Math.cos(a-wharf)
  const landing=mix(rise,-11.875,clamp((along-57)/69))
  return mix(bank,landing,smooth((44-Math.abs(side))/29)*smooth((along-40)/14))
}

export const site:SiteDef={
  id:'sarkomand',scene:21,frame:'surface',zone:'ground',origin,yaw:0,radius:324,
  owns:{sarkomand:'well'},
  realm:{id:'carved',inks:[0xc9c2b0,0xbdb8aa,0xd6cbb4],paper:0xc9d2b4,shadowFloor:.204},
  light:{name:'Phosphorescent cloud',time:{mode:'fixed',hour:15.4},sun:true,sky:true,
    direct:0xe2e2c4,ambient:0x687068,horizon:0xa9cf98,hazeDistance:720},
  matter:{'':'granite','architecture-onyx':'polishedOnyx','architecture-polishedOnyx':'polishedOnyx','architecture-cyclopean':['cyclopean',.45],'architecture-trim':['limestone',.9],
    'architecture-trim-reliefs':'trim','architecture-trim-basins':'trim','architecture-flagstones':['flagstones',1.35],'architecture-basalt-quays':'basalt','architecture-basaltPaving':'basaltPaving',
    'architecture-basalt-slide':'basalt','architecture-monastery':['monastery',.6],'architecture-moss':'flagstones','architecture-soot':['monastery',.55],'architecture-limestone-nitre':'alabaster',
    'architecture-lichenMarble':'lichenMarble','architecture-granite-lions':'granite','architecture-granite-crowns':'granite','granite-spur':'strata','strata-':'strata'},
  climate:{damp:.8,moss:.8,dust:.15,soot:.4},
  anchors:{
    well:{position:[0,0,0],landmark:rim},'sarkomand-entry':{position:[0,0,0]},
    'leng-slide-exit':{position:[-14,0,-8]},'pillar-avenue':{position:[-53,rise,0]},
    'basalt-quay':{position:[-95,-11.875,104]},
  },
  terrain:{bounds:[-182,-162,168,180],priority:26,feather:25,
    sample(x,z,h) {
      const r=Math.hypot(x-centre,z),a=Math.atan2(x-centre,z)
      const side=r*Math.sin(a-wharf),along=r*Math.cos(a-wharf)
      const length=112+38*smooth((42-Math.abs(side))/24)*smooth(along/40)
      const road=streets.some(([t])=>Math.abs(a-t)<.04)
      const grit=.57*Math.sin(.14*x+.17*z)+.29*Math.sin(.27*x-.17*z)
      const street=court(r,a)+(road?0:grit*smooth((r-46)/9))-.19
      const ground=r<18?0:street
      const height=mix(ground,h,smooth((r-length+6)/24))
      return {height,ground:road?'road':'basalt',wetness:.34,excluded:r<18}
    }},
  views:[
    {name:'twin-lions',eye:[-43,5.35,-2],target:[2,3.7,0],fov:40,reveal:{target:lions,minShare:.0015}},
    {name:'mockery',eye:[-1,1.92,1.6],target:[3,5,4.4],fov:55},
    {name:'the-mouth',eye:[-18,2,-4],target:[-4,-1,1],fov:64},
    {name:'six-portals',eye:[-28,53,55],target:[-7,1,0],fov:68},
    {name:'sphinx-road',eye:[-60,8.15,1],target:[-84,14,0],fov:56},
    {name:'wharves',eye:[-101,-9.4,111],target:[-64,7,70],fov:52},
    {name:'downward',eye:[-2,-12,-4],target:[-9,-14,-7],fov:68},
    {name:'coin',eye:[-6,-84,1],target:[-7,0,0],fov:42},
  ],
  must:[
    {evidence:'geometry',name:lions,text:'Two snarling winged lions of diorite, their heads twenty feet above the court'},
    {evidence:'view',view:'twin-lions',text:'The broken double colonnade opens on a round plaza under luminous cloud'},
    {evidence:'count',count:6,names:streets.map((_,i)=>gate(i)),text:'Six gates crowned with sphinxes'},
    {evidence:'geometry',name:rim,text:'The broken balustrade around the black well'},
    {evidence:'view',view:'coin',text:'The daylight shrinks above the spiral descent'},
  ],
}
