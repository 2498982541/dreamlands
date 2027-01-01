import { build,grid,Parts,pose } from '../_kit-west/model.ts'
import { sides,tau,clamp } from '../_kit-west/plan.ts'
import { random } from '../../core/random.ts'
import { town } from '../_kit-west/houses.ts'
import { garden } from '../../flora/index.ts'
import { mills } from './site.ts'
import { Mass, Talus, inputs as rocks } from '../_kit-rock/mass.ts'
import { drop as lay, pebbles, pick, scatter, seat, stones, type Bed } from '../_kit-rock/rocks.ts'
import { inputs as west } from '../_kit-west/model.ts'
export const inputs=[...west,...rocks,'src/flora/*.ts']

const timber=0x5b3d2e,red=0x935130,wall=0xc9bd9c,roof=0x6d5a45,rubble=0x8c8674,trim=0x7a5a3c,dark=0x231e24
// What makes a mill of a box: a base of rubble, the frame of the gable, a stack, shutters, a hoist.
function dress(p:Parts,type:number,k:number) {
  const w=type===2?10:8,d=type===1?10:8,h=(type===0?1:2)*3.8+.52,z=d/2,rise=3.64
  for(const s of sides) {
    p.box(rubble,s*(w/2+.03),-1.1,0,.42,2.35,d+.5)
    p.box(rubble,s*(w/2-1.35),-1.1,z+.02,2.7-(type===4?.6:0),2.1,.42)
    // Quoins, no two alike.
    for(let i=0;i<Math.floor(h/.62)-2;i++) for(const e of sides)
      p.box(rubble,s*(w/2-.2),1.25+i*.62,e*(z-.18),.66+(i%2)*.34,.52,.62+((i+1)%2)*.34)
  }
  p.box(rubble,0,-1.1,-z-.02,w+.5,2.2,.42)
  for(const e of sides) {
    const y=h+.05, f=e*(z+.13)
    p.box(timber,0,h-.08,f,w+.3,.34,.3)
    p.rod(timber,[0,y,f],[0,h+rise-.4,f],.15,.15,4)
    for(const s of sides) {
      p.rod(timber,[s*w*.42,y+.1,f],[s*.12,h+rise-.7,f],.14,.14,4)
      p.rod(timber,[s*w*.16,y,f],[s*w*.27,h+rise*.42,f],.11,.11,4)
      if(type) p.rod(timber,[s*(w/2-.3),4.6,f],[s*(w/2-1.7),h-.35,f],.12,.12,4)
    }
  }
  // A small light in the gable, with its own sill and shutters.
  p.box(dark,0,h+.75,z+.03,.84,1.05,.16)
  p.box(trim,0,h+.6,z+.2,1.24,.16,.34)
  for(const s of sides) p.box(red,s*.74,h+.72,z+.17,.56,1.12,.09)
  p.rod(timber,[0,h+rise-1.05,z-.6],[0,h+rise-1.05,z+1.9],.13,.13,5)
  // The stack climbs the back wall, broad at its foot.
  const x=(k%2?1:-1)*w*.24
  p.box(rubble,x,-1.1,-z-.55,2.1,4.2,1.15)
  p.box(rubble,x,3.1,-z-.42,1.45,h+rise-2.1,.95)
  p.box(trim,x,h+rise+1,-z-.42,1.75,.24,1.25)
  for(const s of sides) p.box(rubble,x+s*.42,h+rise+1.24,-z-.42,.34,.62,.7)
  // Boards of a lean-to, and stones laid on the eaves against the wind of the fall.
  p.box(timber,-x*1.05,2.7,-z-1.15,w*.42,.16,2.5)
  for(const s of sides) p.post(timber,-x*1.05+s*w*.18,-.9,-z-2.2,.13,3.6,.11,6)
  for(let i=0;i<4;i++) for(const s of sides) p.box(rubble,s*(w/2+.12),h+.36,(i-1.5)*d*(.21+.03*(i%2)),.42+.1*(i%3),.17,.34,.5*i)
}
export const bake=build(b=>{
  town(b,{wall,beam:timber,roof,top:'gable',trim},mills)
  for(const type of new Set(mills.map(m=>m.type))) for(const k of [0,1]) {
    const own=mills.filter((m,i)=>m.type===type && i%2===k)
    if(!own.length) continue
    const p=new Parts()
    dress(p,type,k)
    b.repeat('house-frame-'+type+k,p,own.map(m=>pose(m.x,m.y,m.z,m.a)))
  }
  const scarp=new Mass(),debris=new Talus(b.rng,(x,z)=>b.ctx.site.terrain!.sample(x,z,0).height)
  for(const side of sides) {
    for(let i=0;i<7;i++) {
      const x=side*(31+10*i),z=-49-5*b.rng()
      const h=88-1.77*Math.max(0,Math.abs(x)-60)+16*b.rng()
      scarp.spur(x,0,z,6+b.rng()*6,h,11+b.rng()*7,side*.25,i+side)
    }
    for(let j=0;j<66;j++) debris.stone(side*(27+46*b.rng()),-36-6*b.rng(),.08+1.04*b.rng()**4)
  }
  const plants=garden(b.ctx), tail=random('where the race gives out'), wet:Bed={}
  for(let i=0;i<150;i++) {
    const z=46+36*tail(), side=i%2?1:-1, t=Math.min(1,(z-44)/32)
    const edge=6.6*(1-.94*t*t*(3-2*t)), x=1.8*t*Math.sin(z*.21)+side*(edge+.2+2.6*tail()**2)
    plants.add('reeds',x,-.05,z,tail()*tau,.55+.5*tail())
    if(i%8) continue
    const name=pick(i%10?pebbles:stones,tail)
    lay(wet,name,seat(name,x-side*(.4+tail()),0,z+tail(),.14+.5*tail()**3,tail,[0,1,0]))
  }
  plants.bake()
  scatter(b.ctx,wet,{prefix:'ford-',cellSize:80,tint:.6})
  scarp.emit(b.ctx,'escarpment')
  debris.emit(b.ctx)
  const gutter=new Parts(),ledges=[]
  gutter.box(timber,0,-.19,0,9.61,.22,.48)
  for(const s of sides) gutter.box(red,0,0,.23*s,9.78,.22,.09)
  for(const {x,z,a,type} of mills) {
    const h=type===0?4:7.8, w=type===2?5:4
    for(const k of sides) {
      ledges.push(pose(x,h,z+k*(w+.63)))
      for(const end of sides) b.rod(timber,[x+3*end,h-1,z+k*(w-.16)],[x+3*end,h,z+k*(w+.73)],.143)
      b.rod(red,[x+3.78*Math.sin(a),h,z+k*(w+.67)],[x+4.4*Math.sin(a),0,z+k*(w+.86)],.16)
    }
  }
  b.repeat('eaves',gutter,ledges)
  const wheel=new Parts(),wheels=new Parts()
  for(const side of sides) {
    wheel.ring(red,0,0,0,3.22,.23,24).rotateZ(Math.PI/2).translate(side*.72,0,0)
    for(let j=0;j<6;j++)
      wheel.box(timber,side*.72,-3.23,0,.24,6.46,.19).rotateX(j*tau/12)
  }
  for(let j=0;j<20;j++) wheel.box(0xa56b36,0,3.12,0,1.89,.61,.19).rotateX(tau*j/20)
  for(const k of sides) for(const [i,z] of [-17,6,29].entries()) {
    if(i===1 && k<0) continue
    wheels.join(wheel,pose(5.56*k,3.56,z))
    b.rod(timber,[4.39*k,3.56,z],[9.24*k,3.56,z],.36)
    b.floor(timber,8*k,-1,z,.78,5.21,.82)
    b.solid.box(timber,5.56*k,0,z,1.84,6.76,5.9)
  }
  b.effect('wheels',wheels)
  // The great fall: three loose sheets one before another, and cords of water that leap clear of them.
  const veil=new Parts(),flood=new Parts()
  const drop=(x:number,v:number,out:number):[number,number,number]=>[x,83*v,-33-23*v**5+out]
  for(const [width,out,colour] of [[62,-.6,0x5f9fae],[50,.5,0x8abdbe],[38,1.5,0xa9d6d4]] as const)
    veil.add(colour,grid(50,32,(u,v)=>drop((u-.5)*width,v,out+1.6*Math.sin(u*width*.43+out)*(1-v*.6)+.7*Math.sin(u*width*1.3+2*v))))
  for(let i=0;i<34;i++) {
    const x=-23+46*(i+b.rng())/34, out=1+2.6*b.rng(), top=.72+.28*b.rng(), lean=(b.rng()-.5)*3.4
    const path=Array.from({length:12},(_,j)=>{ const v=top*(1-j/11); return drop(x+lean*(1-v)*(1-v),v,out*(1-v*v)+1.2) })
    const r=.3+.8*b.rng()**2
    veil.tube(i%3?0xb4dcda:0xe4f4f2,path,t=>r*(.25+1.1*Math.sin(Math.min(1,t*1.15)*Math.PI*.8)),7,30)
  }
  flood.add(0x427875,grid(10,56,(u,v)=>{
    const z=80-123*v, tail=clamp((z-44)/32)
    // Below the village the stream thins away among reeds and wet stones.
    const w=(6.2+19*clamp((-z-21)/12)+.7*Math.sin(z*.38))*(1-.94*tail*tail*(3-2*tail))
    return [(u*2-1)*w+1.8*tail*Math.sin(z*.21),.169+.037*Math.sin(50*v+u)-.063*Math.max(z-76,0),z]
  }))
  flood.add(0x5b9690,grid(20,8,(u,v)=>[(u-.5)*(52+6*Math.sin(v*5)),81.31+1.75*(1-v)**6,-55-28*v]))
  for(const z of [-27,-5,17,42]) {
    b.floor(timber,0,-.12,z,14,.52,3.92)
    for(const k of sides) b.box(red,0,.34,z+k*1.93,14.49,.124,.19)
  }
  for(let i=-4;i<=4;i++) {
    const g=b.box(0x4f5b4e,i*4.44,-.7,-42,4.76,40+b.rng()*12,5.9)
    b.solid.add(0,g.clone())
  }
  b.effect('curtain',veil);b.effect('river',flood)
  
  b.horizon.box(0x98c3c3,0,-1,-40,51,83,8)
},[[timber],[wall],[roof],[rubble,0x4f5b4e],[trim,red,0xa56b36],[dark]])
