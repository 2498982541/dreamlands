import { mapToFrame } from '../../core/coordinates.ts'
import type { SiteDef } from '../../core/site.ts'
import { smooth } from '../../terrain/field.ts'

export const arch='architecture-cyclopean'
export const site:SiteDef={
  id:'sarkomand-stair',scene:21,frame:'underworld',zone:'ground',yaw:0,radius:300,
  origin:mapToFrame('underworld',.4215,.0656,117.375),
  realm:{id:'carved',inks:[0xb9b6aa,0xc4c1b4,0xa9aaa4],paper:0xb8bdb4,shadowFloor:.223},
  matter:{'architecture-cyclopean':['cyclopean',.8],'architecture-flagstones':['flagstones',1.4],'architecture-moss':'flagstones','architecture-soot':['monastery',.55],'architecture-limestone-nitre':'alabaster','granite-':'strata','granite-scree':'granite'},
  climate:{damp:.85,moss:.75,dust:.1,soot:.5},
  light:{name:'Twilight of inner earth',time:{mode:'fixed',hour:9},sky:false,sun:false,
    ambient:0x60779b,direct:0,horizon:0,hazeDistance:620},
  anchors:{'sarkomand-exit':{position:[0,0,0],landmark:arch}},
  owns:{'sarkomand-stair':'sarkomand-exit'},
  terrain:{bounds:[-100,-100,100,100],priority:21,feather:35,
    sample(x,z){
      const r=Math.hypot(x,z)
      const height=smooth((r-41)/20)*(.28*Math.sin(x*.32+z*.13)+.32*Math.sin(x*.12-z*.14))
      return {height,ground:'stone',wetness:.62,excluded:false}
    }},
  views:[
    {name:'below',eye:[1,2,-33],target:[-5,8,0],fov:52},
    {name:'the-last-turn',eye:[-4,3,6],target:[0,2,-6],fov:67},
    {name:'the-abyss',eye:[0,1.92,-8],target:[5,3,-45],fov:58},
  ],
  must:[{evidence:'geometry',name:arch,text:'The spiral stair issues from a mountain vault into the great abyss'}],
}
