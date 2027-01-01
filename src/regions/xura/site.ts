import { mapToFrame } from '../../core/coordinates.ts'
import type { SiteDef } from '../../core/site.ts'
import { smooth,clamp } from '../../terrain/field.ts'
import { bank, summer } from '../_kit-coast/plan.ts'

export const arbours=[
  [0,0,2],[-58,9,1.51],[82,3,1.6],
  [0,149,1.15],[-34,154,.88],[-67,160,1.22],[38,148,1.22],[83,148,.97],
]
export const margin=(x:number)=>181+smooth(Math.abs(x)/53)*(6*Math.sin(.12*x)+16*Math.sin(.058*x))
export function level(x:number,z:number) {
  const w=Math.abs(x), shore=margin(x)
  const hills=7.2*Math.cos(x*.066)+2.8*Math.sin(x*.027+z*.15)
  const bend=9*Math.sin(z*.014)*Math.sin(x*.038)
  const y=1+66*clamp((135-z+bend*.44)/110)+smooth((w-33)/69)*smooth((140-z)/120)*hills
  const slope=1+(shore-z)*.57
  const headland=(w-126-.174*Math.max(0,z-190))*.42+5+hills
  return Math.max(-24,Math.min(y,Math.max(slope,headland)))
}
export const site:SiteDef={
  ...summer('xura',324),origin:mapToFrame('surface',.284,.8442),owns:{xura:'bower'},
  anchors:{
    bower:{position:[0,67,0],landmark:'arbours'},
    'flowering-shore':{position:[0,1,179]},
    wind:{position:[0,1,158]},
  },
  terrain:bank([-579,-274,579,1556],139,level,x=>Math.abs(x)<2.8?'sand':'meadow'),
  views:[
    {name:'flowering-shore',eye:[-42,6,259],target:[9,17,132],fov:46},
    {name:'wind-from-land',eye:[.4,2.79,157],target:[4.3,2,149],fov:54},
    {name:'lost-song',eye:[9,69.3,20],target:[2,74,0],fov:52},
  ],
  must:[
    {text:'缀满百合与鲜花的海岸',evidence:'view',view:'flowering-shore'},
    {text:'花木掩映下的凉亭',evidence:'geometry',name:'arbours'},
    {text:'歌声与隐约的笑声',evidence:'sound',name:'voices'},
    {text:'风从内陆吹来',evidence:'view',view:'wind-from-land'},
  ],
}
// Petals and leaves, not woven stuff.
site.matter={blossom:'plain','petal-fall':'plain',lilies:'plain',sleepers:'plain'}
