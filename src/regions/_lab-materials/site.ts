import type { SiteDef, View } from '../../core/site.ts'
import { names, type MaterialName } from '../../render/material-layout.ts'

const groups:MaterialName[][]=[
  ['porphyry','limestone','trim'],
  ['flagstones','cobbles','terracotta'],
  ['plasterWarm','plasterPale','clayRoof'],
  ['oak','iron','timber'],
  ['strata','granite','scree'],
  ['path','turf','snow'],
  ['dryStone','slate','frozenEarth'],
  ['marble','turquoise','bronze'],
  ['onyx','wool','path'],
]
const places:MaterialName[][]=[
  ['limewash','daub','thatch'],
  ['brick','shingles','sandstone'],
  ['mudBrick','alabaster','copper'],
  ['lacquer','canvas','silk'],
  ['leather','pebbles','basalt'],
  ['basaltPaving','polishedOnyx','inlaidOnyx'],
  ['cyclopean','monastery','soot'],
  ['bone','skullGravel','blackMud'],
  ['meadow','furrows','forestFloor'],
  ['oakBark','deadBark','moss'],
  ['fungus','lava','ash'],
  ['dune','blackSand','wetSand'],
  ['ice','glassCliff','lunarCrust'],
  ['coralStone','lichenMarble','marble'],
]
export const distances=[60,300]
const close=(group:MaterialName[])=>({group,distance:0})
const boards=(distance:number)=>names.map(name=>({group:[name],distance}))
export const displays=[
  ...groups.map(close),...boards(distances[0]),
  ...places.map(close),...boards(distances[1]),
]
export const panel:[number,number,number]=[0,20,-80]
export const width=3.5
export const radius=.69
export const centre:[number,number,number]=[0,radius,1.45]

export const site:SiteDef={
  id:'_lab-materials',scene:null,owns:{},anchors:{},
  frame:'surface',zone:'ground',origin:[0,0,0],yaw:0,radius:260,
  realm:{id:'impasto',inks:[0xffffff,0xffffff],paper:0xebe4d7,shadowFloor:0},
  light:{
    name:'Raking light',time:{mode:'fixed',hour:16.6},sky:false,sun:true,
    direct:0xffe7c7,ambient:0xa2b4d2,horizon:0x252831,hazeDistance:20000,
  },
  views:displays.map(({group,distance}):View=>distance
    ? {name:group[0]+' · '+distance+' m',eye:[0,panel[1],panel[2]+distance],target:panel,fov:36}
    : {name:group.join(' / '),eye:[0,2.12,6.65],target:[0,1.16,1],fov:46}),
  must:[],
}
