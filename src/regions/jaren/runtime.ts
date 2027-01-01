import { live,shade } from '../_kit-west/live.ts'
import { murmur } from '../../audio/scene.ts'
import { attachGarden } from '../../render/extensions/flora.ts'
import { stream } from '../_kit-west/water.ts'

import { gold, night, type Ink, type Lamp } from '../_kit-west/night/index.ts'
import { awake, west } from '../_kit-west/night/windows.ts'
import { banks } from './site.ts'

// The lamps of Jaren hang beneath its nine bridges and light the water, not the street.
const copper:Ink=[1.85,.72,.17]
const lamps:Lamp[]=Array.from({length:9},(_,i):Lamp=>
  ({at:[i%2?1.1:-1.1,12.6,11*(i-4)],hung:15.9,ink:copper,power:3,reach:14,size:1.7,water:.9}))
for(const i of [-3,-1,1,3]) lamps.push({at:[-14*Math.sign(i),18.15,11*i+1.46],foot:17.8,ink:gold,power:1.5,reach:8,size:.9,late:Math.abs(i)===3?.6:0})

export const attach=live([
  {kind:'merchant',action:'walk',path:[[-12,17.12,0],[12,17.12,0]]},
  {kind:'woman-with-jar',action:'carry',path:[[16,17,-29],[16,17,36]]},
],async rt=>{
  attachGarden(rt)
  const water=await shade(rt,'zuro-arm',stream)
  const stop=await murmur(rt,'river',(x,z)=>.54*Math.max(0,1-Math.abs(x)/26)*Math.max(0,1-Math.abs(z)/90))
  const dark=night(rt,{lamps,panes:awake(west(banks,'gable'),'jaren',{ink:copper,share:.65,rooms:.45})})
  return ()=>{dark();stop();water()}
})
