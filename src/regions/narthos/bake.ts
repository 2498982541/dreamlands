import { build, Parts,pose } from '../_kit-west/model.ts'
import { town } from '../_kit-west/houses.ts'
import { sides,tau } from '../_kit-west/plan.ts'
import { garden } from '../../flora/index.ts'
import { valley } from './site.ts'
export { inputs } from '../_kit-west/model.ts'

export const bake=build(b=>{
  const wood=0x523427, bark=0x8d7a68, hearth=0xa87752
  town(b,{wall:0xdac9a4,roof:0x6e6743,trim:hearth,beam:wood,top:'gable'},[
    {x:0,y:0,z:0,a:0,type:4},
  ])
  b.box(hearth,0,-.28,-3.71,5.2,3.52,.51)
  b.solid.box(hearth,0,-.28,-3.71,5.2,3.52,.51)
  for(const s of sides) {
    b.box(wood,s*2.16,0,0,.72,.46,4.74)
    for(let j=0;j<5;j++) b.oval(0xb0874e,s*2.11,.48,j-2,.4,.19,.53)
    b.box(wood,s*2.42,-.35,4.24,.27,3.67,.37)
  }
  b.box(wood,0,3.25,4.31,5.73,.28,.57)
  b.box(0x7e4b2f,0,.01,.29,2.83,.031,5.03)
  b.box(0x3b2a21,0,0,-3.31,1.76,1.45,.3)
  b.box(0x473332,0,1.45,-3.25,2.34,.25,.68)
  for(const s of sides) b.box(0xb5936d,s*.95,0,-3.22,.27,1.51,.52)
  b.horizon.post(hearth,-4.11,0,-2.6,.84,9.2,.78,4)
  b.floor(hearth,-4.11,-.1,-2.6,1.33,8.3,1.76)
  b.box(wood,-4.11,8.2,-2.6,1.57,.43,2)
  b.box(hearth,-4.11,8.63,-2.6,1.45,.58,1.85)
  const trunk=[[7,-.62,2,1.6],[6.32,3,2,1.22],[7.68,5.56,2.3,1.1],[6.63,8,1,.99],[5,11,2.1,.88],[.7,13,1.6,.57],[-4,14.5,-.5,.32],[-7,17.25,-2,.14]]
  b.tube(bark,trunk.map(([x,y,z])=>[x,y,z] as const),t=>{
    const i=Math.min(trunk.length-2,Math.floor(t*(trunk.length-1))),f=t*(trunk.length-1)-i
    return (trunk[i][3]*(1-f)+trunk[i+1][3]*f)*(1+.06*Math.sin(t*41))+(t<.06?.5*(1-t/.06):0)
  },20,27)
  for(let i=1;i<trunk.length;i++) {
    const [x,y,z,r]=trunk[i-1],[u,v,w,t]=trunk[i]
    if(i<3) b.solid.rod(bark,[x,y,z],[u,v,w],r,t,9)
    b.horizon.rod(bark,[x,y,z],[u,v,w],r,t,5)
  }
  const crown=garden(b.ctx)
  for(let i=0;i<26;i++) {
    const [x,y,z]=trunk[3+i%5], a=i*2.41, r=2+4*b.rng()
    const u=x+Math.sin(a)*r,v=y+1.4+2.6*b.rng(),w=z+Math.cos(a)*r
    b.tube(bark,[[x,y,z],[x+(u-x)*.5,y+(v-y)*.25,z+(w-z)*.5],[u,v,w]],t=>.34-.27*t,7,7)
    // Shoots as thick as young trees, each with its own top.
    if(i%5!==3) crown.add('ash-bough',u,v-1.6,w,a,.30+.10*b.rng())
    if(i%2) crown.add('elm-bough',x+(u-x)*.6,y+(v-y)*.4-1,z+(w-z)*.6,a+1,.27+.09*b.rng())
    b.horizon.oval(0x729042,u,v,w,2.7,2,2.87,6)
  }
  crown.bake()
  const fence=new Parts(), rails=[]
  fence.rod(wood,[0,-.4,0],[0,.96,0],.091,.066)
  fence.rod(wood,[0,.69,0],[0,.66,3.26],.08)
  for(const s of sides) for(let i=0;i<3;i++) for(let j=-16;j<16;j++) {
    if((j+i*5)%11===0) continue
    const z=j*3,x=s*(19+9*i)-11*Math.sin(z*.031)
    rails.push(pose(x,valley(x,z),z,Math.atan(-.341*Math.cos(z*.031))))
  }
  b.repeat('hurdles',fence,rails)
  for(let j=0;j<8;j++) {
    const t=tau*j/8
    b.tube(bark,[[7,1.4,2],[7+Math.sin(t)*1.5,.35,2+Math.cos(t)*1.5],[7+Math.sin(t+.2)*3.4,-.3,2+Math.cos(t+.2)*3.4]],u=>.62-.44*u,8,8)
  }
},[[0xdac9a4],[0x6e6743],[0x523427,0x7e4b2f,0x3b2a21,0x473332],[0xa87752,0xb5936d],[0x8d7a68]])
