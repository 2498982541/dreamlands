import type { SiteDef } from '../../core/site.ts'
import { gap, ground, light, moon, origin, realm, ring, slab, trail } from './plan.ts'

export const site: SiteDef = {
  id:'enchanted-wood',scene:2,owns:{'enchanted-wood':'heart'},frame:'surface',zone:'ground',
  origin,yaw:0,radius:430,realm,light,
  anchors:{
    heart:{position:[0,0,0],landmark:'elder-stones'},
    'oak-tunnel':{position:[52,0,-60]},
    'iron-ring':{position:[slab.x,.5,slab.z]},
    circle:{position:[ring.x,0,ring.z]},
    'moon-tree':{position:[moon.x,0,moon.z],landmark:'moon-tree'},
  },
  // Ink 0 is bark or stone, 1 moss or skin, 2 pale wood or gills.
  matter:{'':['oakBark','moss','deadBark'],'dead-':'deadBark',fern:'plain',crown:'plain',zoog:'plain',moss:['plain','moss'],
    bonnet:'fungus',puffball:'fungus',trumpet:'fungus',coral:'fungus',bracket:'fungus','moon-tree':['deadBark','deadBark','deadBark'],
    'elder-stones':['granite','moss'],'iron-ring-slab':['granite','moss'],'iron-ring':'iron','last-steps':'granite','hollow-inside':['oakBark','fungus','fungus']},
  climate:{damp:.9,moss:.7,dust:0,snow:0,soot:0},
  terrain:{bounds:[-48,-128,112,48],priority:18,feather:0,
    sample(x,z,h) {
      return {height:ground(x,z,h),ground:gap(trail,x,z).r<2.4 ? 'road' : 'forest',wetness:0,excluded:false}
    }},
  views:[
    {name:'heart',eye:[-13,5.2,24],target:[13,1.6,-14],fov:58},
    {name:'iron-ring-slab',eye:[-1.4,2.5,5.6],target:[5.7,.3,9.4],fov:54,reveal:{target:'iron-ring-slab',minShare:.012}},
    {name:'tunnel',eye:[56,2.6,-78],target:[50,2.8,-56],fov:55},
    {name:'moon-tree',eye:[4,2.4,-16],target:[-13,3.4,-27],fov:52},
    {name:'council',eye:[27,2.6,-1],target:[41,2.4,-4],fov:55},
  ],
  must:[
    {evidence:'geometry',name:'elder-stones',text:'A circle of great mossy stones'},
    {evidence:'geometry',name:'iron-ring-slab',text:'A mighty slab with an iron ring three feet wide'},
    {evidence:'geometry',name:'moon-tree',text:'A tree unlike the others, from a seed dropped on the moon'},
    {evidence:'geometry',name:'council-tree',text:'The hollow tree where the Zoogs sit in council'},
    {evidence:'sequence',events:['stir'],text:'Now and then the slab moves, very slightly'},
  ],
}
