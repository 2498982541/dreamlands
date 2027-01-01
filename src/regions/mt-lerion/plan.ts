import type { Vec3 } from '../../core/frames.ts'
import { clamp, mix, smooth } from '../../terrain/field.ts'

export const origin:Vec3=[-304,0,3216.5184]
export const ascent:Vec3[]=[
  [-236,144,153],[-184,171,128],[-139,209,172],[-86,249,129],
  [-135,281,99],[-78,320,83],[-25,361,139],[43,403,89],
  [-23,444,67],[19,468,49],[-21,490,35],[4,505,14],[0,507,0],
]
export const valley:Vec3[]=[[-361,74,197],[-303,108,185],ascent[0]]
export const source:Vec3[]=[ascent[8],[-43,456,52],[-44,462,30]]

// Give the walker a level turning place between opposite gradients. Blend
// neighbouring terraces off the track to avoid a step down the watershed.
const slopes=[ascent,source,valley].flatMap(points=>points.slice(1).map(([u,v,w],i)=>{
  const [a,b,c]=points[i],length=Math.hypot(u-a,w-c)
  return {a,b,c,dx:(u-a)/length,dz:(w-c)/length,rise:v-b,length}
}))
export function path(x:number,z:number) {
  let d=48,height=0,total=0,weight=0
  for(const s of slopes){
    const dx=x-s.a,dz=z-s.c,t=Math.max(0,Math.min(s.length,s.dx*dx+s.dz*dz))
    const r=Math.sqrt((dx-s.dx*t)**2+(dz-s.dz*t)**2)
    if(r>=48) continue
    const y=s.b+s.rise*clamp((t-2.7)/(s.length-5.4))
    const w=(48-r)**2/(1+(r/8)**3)
    weight+=w
    total+=y*w
    if(r<d){d=r;height=y}
  }
  if(d>4&&d<48) height=mix(height,total/weight,smooth((d-4)/5))
  return {d,height}
}

// The falls spread through five shallow bowls before reaching the head
// of the surveyed ribbon, whose first level is 146 m.
export function skai(x:number) {
  const t=clamp((x+208)/164)
  const step=t*5
  const u=step-Math.floor(step)
  const z=111.4816-91*t+7.3*Math.sin(t*15)*Math.sin(Math.PI*t)
  const width=4.6+5.8*Math.sin(u*Math.PI)**2+6*(1-smooth(t*6))+1.8*smooth((t-.94)/.06)
  const y=146.12+315*(t*.21+.158*(Math.floor(step)+smooth((u-.45)/.39)))
  return {z,width,y}
}

export function spring(x:number,z:number,base:number) {
  const r=Math.hypot(x,z),a=Math.atan2(x,z)
  const ridge=507-Math.max(0,r-12)*(1.29+.115*Math.sin(8*a)+.125*Math.cos(5*a))
    +smooth((r-18)/60)*(5*Math.cos(x*.13+z*.12)+8*Math.sin(x*.05-z*.09))
  let h=mix(base,ridge,smooth((303-r)/144)*smooth((x+218)/55))
  const creek=skai(x)
  const bank=Math.hypot(z-creek.z,Math.max(x+44,-208-x,0))-creek.width
  const gorge=Math.max(bank,0)
  const level=creek.y-.66+gorge*.51+gorge*gorge*.018
  h=mix(h,level,smooth((43-gorge)/38)*smooth((x+216)/8))
  const {height,d}=path(x,z)
  h=mix(h,height,smooth((45-d)/40)*smooth((gorge-.4)/5))
  h=mix(507,h,smooth((r-7)/9))
  const bedrock=bank<12 || h>425 || d>9+2.3*Math.sin(x*.21+z*.092)
  const ground=d<2.3?'road':bedrock?h>468?'stone':'basalt':'silt'
  return {height:h,ground,wetness:.41+.57*smooth((7-bank)/9),excluded:false}
}
