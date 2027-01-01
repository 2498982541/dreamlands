import { DoubleSide } from 'three'
import { plain } from '../../render/material.ts'
import { smoke } from '../_kit-ulthar/smoke.ts'
import { shade } from '../_kit-west/live.ts'
import { live } from '../_kit-rim/live.ts'
import { every, murmur, struck } from '../../audio/scene.ts'
import { smooth } from '../../terrain/field.ts'
import { roofs } from './site.ts'

import { night, type Ink, type Lamp, type Pane } from '../_kit-west/night/index.ts'
import { place } from '../_kit-west/night/windows.ts'

// Behind the shut wall somebody is at home. Its windows are lit, its three beacons burn, and at the gate that
// does not open hangs no lamp.
const sick:Ink=[1.45,1.10,.34]
const panes:Pane[]=roofs.flatMap(({x,z},i)=>[-4.6,4.6].map((u,j):Pane=>({m:place(x+u,12.36,z+4.88,0,1.1,1.4),ink:sick,late:((i*7+j*5)%13)/13})))
const lamps:Lamp[]=[[-31,23,16],[31,23,19.1],[-6,-4,31]].map(([x,z,h]):Lamp=>({at:[x,h-3,z+(h>30?4.1:3.1)],hung:h-1.2,ink:sick,size:2.2,power:6,reach:12}))
lamps.push(...[-12.8,12.8].map((x):Lamp=>({at:[x,12.9,28.4],hung:14.6,ink:sick,power:2,reach:9,late:.5})))

export const attach=live([{kind:'gull',action:'glide',path:[[7,32,26],[48,27,5],[-5,30,-29],[-42,23,15]],count:5}],async rt=>{
  const vapour=await smoke(rt,roofs.filter((_,i)=>i%3===0).map(({x,z,h,rise})=>[x+4,h+rise+5.6,z-2]))
  const linen=await shade(rt,'washing-wool',ctx=>({...plain(ctx),side:DoubleSide,
    vertex:`uniform float uTime;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t){
      p.z+=.19*max(0.,14.46-p.y)*sin(p.x*4.+uTime*.077);
    }`}))
  const dark=night(rt,{panes,lamps})
  const near=(x:number,z:number)=>smooth((98-Math.hypot(x,z))/47)
  const crowd=await murmur(rt,'wall-crowd',(x,z)=>.6*near(x,z))
  const bells=struck(rt,'body-bell',({x,z,t})=>[[.6,220],[3,330],[7,220]].map(([at,hz])=>
    ({beat:every(t,19,at),rate:hz/293.7,gain:.7*near(x,z)})))
  return ()=>{dark();vapour();linen();crowd();bells()}
})
