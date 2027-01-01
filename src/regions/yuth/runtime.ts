import { live,watch,effect,light } from '../_kit-middle/live.ts'
import { half } from '../_kit-middle/plan.ts'

import { night, type Ink, type Lamp } from '../_kit-west/night/index.ts'
import { spans } from './site.ts'

// The copyists work on by candle, and the lamps of the two bell towers lead the way over the abyss.
const wax:Ink=[1.8,1.0,.36]
const lamps:Lamp[]=[-1,1].flatMap(k=>[-5,1,7].map((z,i):Lamp=>({at:[k*7.31,1.29,z+.8],ink:wax,power:1.7,reach:8,size:.55,late:i===1&&k>0?.7:0})))
for(const k of [-1,1]) lamps.push({at:[12.59*k,15.9-3*k,12.49*k],hung:17.3-3*k,ink:wax,power:4,reach:12,size:3})
for(const path of spans) for(const i of [2,8,14,20,26]) {
  const [x,y,z]=path[i]
  lamps.push({at:[x+(i%4?2.1:-2.1),y+2.1,z],foot:y,ink:wax,power:2,reach:8.5})
}

export const attach=live([
  {kind:'priest',action:'bow',path:[[-8.29,0,-5]],yaw:half},
  {kind:'priest',action:'bow',path:[[8.29,0,1]],yaw:-half,phase:.37},
  {kind:'priest',action:'stand',path:[[-8.23,0,7]],yaw:half},
  {kind:'priest',action:'walk',path:[[-3.5,.13,6],[-3.4,.13,-7],[4,.13,-6],[3.6,.13,6]]},
],async rt=>{
  const prototype=await effect(rt,'ink-foot',light(.63))
  const prints=Array.from({length:8},()=>prototype.clone())
  for(const foot of prints) {
    foot.visible=false
    prototype.parent!.add(foot)
  }
  prototype.visible=false
  let x0=0,z0=0,count=0
  const off=watch(rt,(x,y,z)=>{
    if(y>.29||Math.abs(x)>5.9||Math.abs(z)>8.4) return
    const a=Math.atan2(x0-x,z0-z)
    if(Math.hypot(x-x0,z-z0)<.54) return
    const p=prints[count%prints.length],side=count%2?.14:-.14
    p.position.set(2.68+x*.38+side*Math.cos(a),.135,3.41+z*.16-side*Math.sin(a))
    p.rotation.y=a
    p.visible=true
    count++
    x0=x
    z0=z
  })
  const dark=night(rt,{lamps})
  return ()=>{dark();off();for(const p of [...prints,prototype]) p.removeFromParent()}
})
