import { live } from '../_kit-west/live.ts'
import { ember, gold, night, type Ink, type Lamp } from '../_kit-west/night/index.ts'
import { awake, west } from '../_kit-west/night/windows.ts'
import { golden, rows } from './site.ts'

// The golden town keeps its lamps in the colonnades, one row above the other, and two fires before the god.
const honey:Ink=[1.9,.98,.22]
const lamps:Lamp[]=rows.slice(0,3).flatMap(([z,y],j)=>[-35,-15.5,15.5,35].map((x,i):Lamp=>
  ({at:[x,y+4.1,z+7],hung:y+5.5,ink:honey,power:2.8,reach:12,size:1.3,late:(i+j)%2?.6:0})))
for(const k of [-1,1]) lamps.push({at:[3.9*k,1.1,2.9],as:'fire',ink:ember,foot:0,power:4,reach:14},
  {at:[4*k,-6.8,71],as:'fire',ink:ember,foot:-7.9,power:1.7,reach:13})

export const attach=live([
  {kind:'noblewoman',action:'walk',path:[[-6,0,13],[-6,0,-14]]},
  {kind:'merchant',action:'talk',count:2,path:[[10,0,12]]},
  {kind:'sailor',action:'walk',path:[[2,-7.875,69],[2,-7.875,40]]},
  {kind:'gull',action:'glide',count:6,path:[[34,14,81],[-31,19,68],[44,28,-4]]},
],rt=>Promise.resolve(night(rt,{lamps,panes:awake(west(golden,'vault'),'aphorat',{ink:gold,share:.7,rooms:.6})})))
