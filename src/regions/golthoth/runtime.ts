import { attachGarden } from '../../render/extensions/flora.ts'
import { live,shade } from '../_kit-west/live.ts'
import { murmur } from '../../audio/scene.ts'
import { plain } from '../../render/material.ts'
import { street } from './site.ts'
import { night, type Ink, type Lamp, type Pane } from '../_kit-west/night/index.ts'
import { place } from '../_kit-west/night/windows.ts'

// No window is lit. Behind the black doors something glows like the inside of an oven, and warms the step.
const oven:Ink=[1.45,.27,.04]
const open=street.filter((p,i)=>p.type!==4 && [0,1,4,1,2,0,3][i%7]<2)
const front=(p:{z:number;type:number})=>p.z+(p.type===1?5:4)
const panes:Pane[]=open.map((p,i)=>({m:place(p.x,p.y+1.45,front(p)-.545,0,2.46,2.95),ink:[.72,.115,.016],late:.09*(i%4),bars:[1,1]}))
const lamps:Lamp[]=open.map((p,i)=>({at:[p.x,p.y+1.1,front(p)+.9],as:'glow',ink:oven,power:2.2,reach:8,late:.09*(i%4)}))

export const attach=live([],async rt=>{
  attachGarden(rt)
  const mist=await shade(rt,'breath',ctx=>({...plain(ctx),
    vertex:`out float warmth;
      uniform float uTime;
      void deform(inout vec3 p,inout vec3 n,inout vec3 t){
        float phase=fract(uTime/139.+floor(p.x*.15)*.17+p.y*.064);
        warmth=sin(phase*3.141593);
        p.z+=phase*3.;p.y+=phase*phase*.42;
      }`,
    surface:'in float warmth; vec3 surface(){return vColour*.72;}',
    alpha:'warmth*.072*pow(abs(dot(normalize(vNormal),normalize(vView))),2.)*(1.-smoothstep(6.,14.,length(vView)))',
  }))
  const dark=night(rt,{panes,lamps})
  const off=await murmur(rt,'breath',(x,z,hour)=>{
    let d=6
    for(const p of street) d=Math.min(d,Math.hypot(x-p.x,z-p.z-(p.type===1?5:4)))
    return (1-d/6)*(.35+.29*Math.sin(hour*166))
  })
  return ()=>{dark();mist();off()}
})
