import { live } from '../_kit-middle/live.ts'
import { gold, night, type Ink, type Lamp } from '../_kit-west/night/index.ts'
import { awake, middle } from '../_kit-west/night/windows.ts'
import { town } from './site.ts'

// Sailors keep late hours. The tavern hangs out its lanterns, and red ones on the quay say where the land ends.
const port:Ink=[1.9,.23,.10], tallow:Ink=[1.8,.70,.15]
const lamps:Lamp[]=[
  ...[-3.4,3.4].map((x):Lamp=>({at:[x,3.75,-6.9],hung:4.7,ink:tallow,power:3.2,reach:13,size:1.25})),
  {at:[0,2.3,-9.6],as:'glow',ink:tallow,power:1.6,reach:8},
  ...[-26.2,2,30.2].map((x):Lamp=>({at:[x,3.3,42.2],foot:.13,ink:port,power:2.6,reach:11,size:1.15})),
  {at:[12,1.15,27],as:'fire',foot:0,power:3.4,reach:14},
  {at:[-19,2.7,8.6],foot:0,ink:tallow,power:1.6,reach:8,late:.7},
]
export const attach=live([
  {kind:'sailor',action:'talk',path:[[6,0,-3]],count:3},
  {kind:'sailor',action:'stand',path:[[-2.96,0,-5.64]],yaw:2.59},
  {kind:'merchant',action:'walk',path:[[-4,0,19],[-3,0,27],[3,0,27],[4,0,13],[4,0,4],[-.6,0,.3]]},
  {kind:'sailor',action:'carry',path:[[15,0,29],[9,0,31],[-7,0,32],[-13,0,28],[3,0,28]]},
  {kind:'gull',action:'glide',path:[[31,15,43],[1,20,65],[-36,10,48],[3,16,25]],count:5},
],async rt=>night(rt,{lamps,panes:awake(middle('thorabon',town),'thorabon',{ink:gold,share:.9,rooms:.7})}))
