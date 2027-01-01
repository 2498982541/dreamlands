import { attachGarden } from '../../render/extensions/flora.ts'
import { cliffs } from '../_kit-rock/cliff.ts'
import { live,shade } from '../_kit-west/live.ts'
import { water } from '../_kit-west/water.ts'
import { light, type Puff } from '../pnath/flames.ts'
import { random } from '../../core/random.ts'
import { murmur } from '../../audio/scene.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'

import { gold, night, type Ink, type Lamp, type Pane } from '../_kit-west/night/index.ts'
import { awake, place, west } from '../_kit-west/night/windows.ts'
import { mills } from './site.ts'

// Somebody lives behind the fall. Their windows are cut in the rock itself, and all one sees of
// them is what the water lets through.
const cave:Ink=[1.9,.86,.24]
const rooms:Pane[]=[[-12.6,9,0],[-8.4,16,.5],[-3.9,8,0],[-4.7,24,0],[.6,17,0],[4.6,10.5,.55],[5.1,29,0],[9.3,20,0],[13,11.5,.6],[-13.2,30,.7],[.3,37,.6]]
  .map(([x,y,late],i)=>({m:place(x,y,-38.7,0,4.6+.8*(i%3),8+1.4*(i%2)),ink:[cave[0]*5,cave[1]*5,cave[2]*5],late,bars:'veiled'}))
const lamps:Lamp[]=[
  ...[[-7.2,-27],[7.2,-5],[-7.2,17],[7.2,42]].map(([x,z],i):Lamp=>({at:[x,2.75,z],foot:0,ink:gold,power:2.6,reach:11,water:.2,banks:5.8,late:i===1?.7:0})),
]

export const attach=live([
  {kind:'merchant',action:'walk',path:[[-11,0,37],[-11,0,-23]]},
  {kind:'woman-with-jar',action:'stand',path:[[8,0,14]],yaw:-1},
],async rt=>{
  attachGarden(rt)
  const scarp=await cliffs(rt,'escarpment')
  const wheels=await shade(rt,'wheels',ctx=>({...plain(ctx),
    vertex:`uniform float uTime;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t){
        vec2 pin=vec2(3.56,6.+23.*round((p.z-6.)/23.));
        float a=-.012*uTime;
        mat2 r=mat2(cos(a),sin(a),-sin(a),cos(a));
        p.yz=pin+r*(p.yz-pin);n.yz=r*n.yz;t.yz=r*t.yz;
      }`,
    surface:realmGLSL+'vec3 surface(){return impasto(normalize(vNormal),normalize(vFlow),vChart,1.,vColour,1.);}',
  }))
  const stream=await shade(rt,'river',ctx=>({...plain(ctx),
    vertex:'out vec2 reach;void deform(inout vec3 p,inout vec3 n,inout vec3 t){reach=p.xz;}',
    surface:realmGLSL+`in vec2 reach;uniform float uTime;uniform vec3 uDay;
      vec3 surface(){
        vec2 p=reach-vec2(0.,.113*uTime);
        float eddy=fleck(p*vec2(2.,.6)+fleck(.65*p));
        vec3 foam=vec3(.56)*smoothstep(.65,.96,eddy);
        return (vColour*(.66+eddy)+foam)*(.28+.83*uDay.x);
      }`,
  }))
  const curtain=await shade(rt,'curtain',water(-13,.8,27))
  const rng=random('spray of the cataract')
  const across=(half:number,y:number,z:number,w:number,h=w):Puff=>({at:[(rng()*2-1)*half,y,z+4*rng()],w,h,ink:[.84,.93,.95]})
  const spray=await light(rt,{
    mist:[
      ...Array.from({length:70},()=>across(27,.5+4*rng()**2,-33,6+7*rng())),
      ...Array.from({length:30},()=>across(22,8+50*rng(),-36,5+5*rng())),
      ...Array.from({length:18},()=>across(25,80+4*rng(),-57,5+4*rng())),
    ],
    drop:Array.from({length:260},()=>across(25,.4,-32,.14,3+7*rng()**2)),
  })
  const dark=night(rt,{lamps,panes:[...rooms,...awake(west(mills,'gable'),'stethelos',{ink:gold,share:.9,rooms:.65})]})
  const stop=await murmur(rt,'river',(x,z)=>.86*Math.max(0,1-Math.hypot(x,z+31)/143))
  return ()=>{dark();scarp();wheels();stream();curtain();spray.put();stop()}
})
