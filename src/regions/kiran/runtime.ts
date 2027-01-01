import { plain } from '../../render/material.ts'
import { live, shade } from '../_kit-west/live.ts'
import { murmur } from '../../audio/scene.ts'
import { distances } from '../_kit-oukranos/live.ts'
import { jet } from '../_kit-oukranos/jet.ts'

import { ember, night, type Ink, type Lamp, type Pane } from '../_kit-west/night/index.ts'
import { place } from '../_kit-west/night/windows.ts'

// A small flame on every newel of the river stair, warm light between the columns of the court, and
// the great pinnacle awake above it. The others sleep but for one window.
const rose:Ink=[1.9,.70,.26]
const lamps:Lamp[]=[-1,1].flatMap(s=>[0,1,2,3].map((i):Lamp=>
  ({at:[s*6.91,48.15-1.8*(i+1)+1.86,34.27+7.5*i],as:'fire',ink:ember,size:.62,power:2.2,reach:8.5,...(i>1?{water:38.25}:{})})))
lamps.push(...[[0,18],[-19,24],[19,24],[-30,3],[30,3]].map(([x,z],i):Lamp=>({at:[x,54.6,z],hung:58.9,ink:rose,power:i?2.6:4,reach:i?12:16,size:1.5})))
const crown=(x:number,z:number,y:number,s:number,h:number,i:number,late:number):Pane=>{
  const a=i*Math.PI/4
  return {m:place(x,y,z).multiply(place(4.22*s*Math.sin(a),4.3*h,4.22*s*Math.cos(a),a,1.75*s,3.7*h)),ink:rose,late,bars:[2,4]}
}
const panes=[...Array.from({length:8},(_,i)=>crown(0,6,63.2,1.65,1.87,i,i%3?.25:0)),
  crown(-32.1,21.7,48.15,1,11.6/10.5,0,.3),crown(-12.1,-21.6,48.15,1,2,7,0),crown(22.4,-4,48.15,1,1.6,0,.6)]

export const attach=live([],async rt=>{
  const dark=night(rt,{lamps,panes})
  const far=distances(rt,476,{'foliage-rose':48,'foliage-magnolia-tree':330,'foliage-olive':314})
  const river=await shade(rt,'channel-water',ctx=>({...plain(ctx),vertex:`
    uniform float uTime;
    void deform(inout vec3 p,inout vec3 n,inout vec3 t){
      float phase=.083*uTime+p.z*3.+p.x;
      p.y+=.024*sin(phase);
      if(vColour.r>.38) p.z-=(p.z>0.?.23:.037)*sin(phase*.92);
    }`}))
  const spills=await shade(rt,'spills',jet)
  const stream=await murmur(rt,'river',(x,z)=>.2*Math.max(0,1-Math.hypot(x,z+10)/25))
  const song=await murmur(rt,'kiran-song',(x,z,hour)=>{
    const dark=Math.min(1,Math.max(0,hour-18,5.6-hour))
    return dark*.45*Math.max(0,1-Math.hypot(x,z+10)/93)
  })
  return ()=>{dark();far();song();stream();river();spills()}
})
