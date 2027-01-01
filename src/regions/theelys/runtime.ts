import { live } from '../_kit-west/live.ts'

import { night, type Ink, type Lamp } from '../_kit-west/night/index.ts'
import { awake, west } from '../_kit-west/night/windows.ts'
import { roofs } from './site.ts'

// The lamps of Theelys hang beneath its piers, a hand above the tide, and the town stands on their
// reflections. Only the lighthouse burns over the roofs.
const lure:Ink=[1.35,1.22,.62]
const lamps:Lamp[]=[[-3.2,100],[3.2,78],[-3.2,57],[30,38.6],[14,38.6],[-22,38.6],[37,17.6],[8,17.6],[-30,17.6],[40.5,-10],[40.5,11]].map(([x,z],i):Lamp=>
  ({at:[x,-3.1,z],hung:-.7,ink:lure,power:3.4,reach:12,size:1.7,water:-7.4,late:i%4===2?.6:0}))
lamps.push({at:[0,17.7,-43.1],hung:19.6,ink:[1.9,1.0,.34],power:4,reach:14,size:3.2})

export const attach=live([
  {kind:'sailor',action:'walk',path:[[1.2,.4,48],[1.2,.4,-29]]},
  {kind:'merchant',action:'talk',count:2,path:[[23,.4,12]]},
  {kind:'gull',action:'glide',count:8,path:[[31,15,41],[-23,21,-24],[16,13,-53]]},
],async rt=>night(rt,{lamps,panes:awake(west(roofs.map(h=>({...h,y:.4})),'flat'),'theelys',{ink:[1.6,1.02,.42],share:.75,rooms:.6})}))
