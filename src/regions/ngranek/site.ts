import type { SiteDef } from '../../core/site.ts'
import { bare, face, length, light, origin, patch, realm, way } from './plan.ts'

const [camp,rock,corner]=[way(0),way(bare),way(length-24)]
export const site: SiteDef = {
  id:'ngranek', scene:7, owns:{ngranek:'ledge'}, frame:'surface', zone:'ground', origin, yaw:0, radius:960,
  realm, light, terrain:patch,
  matter:{climb:'lava',likeness:'lava',icicles:'ice','brow-ice':'ice','ring-of-stones':'lava',
    ashes:'ash',altar:'lava',sacks:'canvas','brick-huts':'mudBrick','cinder-':'granite','far-likeness':'lava'},
  climate:{damp:.34,moss:0,dust:.22,soot:.56},
  anchors:{
    ledge:{position:[0,0,0],landmark:'climb'},
    camp:{position:camp},'bare-rock':{position:rock},
  },
  views:[
    {name:'likeness',eye:[-9,2.4,1.5],target:[face.x-16,face.chin+142,face.z],fov:52,reveal:{target:'likeness',minShare:.2}},
    {name:'elevation',eye:[-430,60,150],target:[face.x,face.chin+150,face.z],fov:36},
    {name:'spur',eye:[72,-34,62],target:[-20,4,10],fov:62},
    {name:'camp',eye:[camp[0]+15,camp[1]+3,camp[2]-13],target:[camp[0]-40,camp[1]+17,camp[2]+40],fov:58},
    {name:'corner',eye:[corner[0],corner[1]+2.6,corner[2]],target:[-60,18,-90],fov:66},
    {name:'abyss',eye:[-14.4,2.6,-3],target:[-120,-250,-20],fov:60},
    {name:'cave',eye:[-7,2.6,5],target:[8,7,-14],fov:70},
    {name:'beneath',eye:[-70,-70,-170],target:[face.x+14,face.chin+118,face.z+20],fov:58},
  ],
  must:[
    {evidence:'geometry',name:'likeness',text:'A god carved on the cliff, larger than any temple'},
    {evidence:'view',view:'likeness',text:'Long narrow eyes, long-lobed ears, thin nose and pointed chin'},
    {evidence:'geometry',name:'vein',text:'The accursed valley of lava below'},
    {evidence:'geometry',name:'embers',text:'The farthermost pile of embers'},
    {evidence:'geometry',name:'altar',text:'Rude altars of the lava-gatherers'},
    {evidence:'sequence',events:['sunset','night-gaunts'],text:'After the red light black shapes seep from the caves'},
  ],
}
