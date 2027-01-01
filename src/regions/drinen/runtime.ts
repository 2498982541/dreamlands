import { live } from '../_kit-middle/live.ts'
import { choir } from '../../audio/scene.ts'
import { banks } from './site.ts'

// The reeds stand on the notes of F. The second bank has a tune.
const reeds=[175,0,349,440,175,349,262,294]
import { night, type Ink, type Lamp } from '../_kit-west/night/index.ts'
import { awake, middle } from '../_kit-west/night/windows.ts'
import { stream } from './site.ts'

// Rush lights: green-gold, low over the water at the three bridges, and behind the reed walls.
const rush:Ink=[1.45,1.05,.26]
const lamps:Lamp[]=[-26,0,24].flatMap((z,i)=>[-1,1].map((k):Lamp=>
  ({at:[stream(z)+k*7.1,1.95,z+(i%2?-2.49:2.49)],foot:.1,ink:rush,power:2.2,reach:9.5,size:1.1,water:-.15,late:i===0&&k<0?.6:0})))
lamps.push({at:[-6.4,2.3,31],foot:0,ink:rush,power:2,reach:9})

export const attach=live([
  {kind:'woman-with-jar',action:'carry',path:[[-5,0,-29],[-7,0,-3],[-6,0,22],[-4,0,2]]},
  {kind:'sailor',action:'stand',path:[[-9,0,10]],yaw:1.6},
  {kind:'merchant',action:'stand',path:[[21,0,-5]],yaw:-1.6},
],async rt=>{
  const dark=night(rt,{lamps,panes:awake(middle('drinen',banks),'drinen',{ink:rush,share:.9,rooms:.6})})
  const still=await choir(rt,banks.map((at,i)=>({kind:i===1?'reed-song':'reed',at})),(i,{t})=>
  i===1?[1,.55]:[reeds[i]/220,.13*(1+Math.sin(.56*t+i))*(.6+.4*Math.cos(.29*t+i*3))])
  return ()=>{dark();still()}
})
