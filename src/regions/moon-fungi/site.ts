import { mix, smooth } from '../../terrain/field.ts'
import type { SiteDef } from '../../core/site.ts'
import { field, ground, light, patch, realm } from '../moon-city/plan.ts'

export const site:SiteDef={
  id:'moon-fungi',scene:15,frame:'moon',zone:'ground',origin:field,yaw:0,radius:891,light,realm,
  owns:{'moon-fungi':'farm'},
  anchors:{
    farm:{position:[0,0,0],landmark:'white-field'},
    'fungus-fields':{position:[-751,ground(29,-212)-80,408]},
    ridge:{position:[-676,-20,286]},
  },
  terrain:{bounds:[-1560,-1260,368,426],priority:16,feather:104,
    sample(x,z,base) {
      // Open a view to the northern horizon between the distant peaks.
      const land=patch(x+780,z-620,80)
      const edge=Math.min(z+1260,x+1560,368-x+280)
      land.height=mix(base,land.height,smooth(edge/441))
      return land
    }},
  views:[
    {name:'earthrise',eye:[-677,-18.3,291],target:[-676,-12,267],fov:59,reveal:{target:'earth',minShare:.035}},
    {name:'fungus-fields',eye:[-6,1.9,10],target:[1,3,-5],fov:62},
    {name:'ranks',eye:[-670,-13,272],target:[-684,-18,293],fov:56},
    {name:'rim',eye:[125,19,654],target:[40,-1,706],fov:54},
  ],
  must:[
    {evidence:'geometry',name:'dead-temples',text:'Ruins with a disquieting symmetry'},
    {evidence:'geometry',name:'white-field',text:'Fields of pale fungi draw back from the walker'},
    {evidence:'geometry',name:'huts',text:'Broad round huts without windows'},
    {evidence:'geometry',name:'moon-trees',text:'Moon-tree groves on the hills'},
    {evidence:'view',view:'earthrise',text:'The shining disc behind the army of cats'},
    {evidence:'sequence',events:['silence','ears','chorus','ranks','earthrise'],text:'The coming of the cats'},
  ],
}
