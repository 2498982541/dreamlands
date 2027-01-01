import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { garden } from '../../flora/index.ts'
import { bakedTerrain } from '../../../tools/world/runtime.ts'
import { boulders, drop, pick, scatter, seat, slabs, stones, type Bed } from '../_kit-rock/rocks.ts'
import { Mass, inputs as rocks } from '../_kit-rock/mass.ts'
import { at, half, show, skyline, solid, Stone, Body, type P } from '../_kit-baharna/stone.ts'
import { highway, origin } from './plan.ts'

export const inputs=[...rocks,'src/regions/_kit-baharna/stone.ts','src/regions/_kit-basalt/carving.ts',
  'build/world-patches.json','src/flora/*.ts']

export const bake:Bake=async ctx=>{
  const {sample}=bakedTerrain('build/assets/world')
  const ground=(x:number,z:number)=>sample('surface',x+origin[0],z+origin[2]).height
  const water=new Stone(), far=new Stone(), fields=new Stone(), body=new Body()
  // Stay inside the banks of Yath. The level of the world lake is 9 cm.
  const point=(x:number,z:number):P=>[x,.138,z]
  for(let z=-272;z<320;z+=16) for(let x=-460;x<380;x+=16) {
    if(x>133 && z<32 || x<-290 && z>96) continue
    if(Math.min(ground(x,z),ground(x+16,z),ground(x,z+16),ground(x+16,z+16),ground(x+8,z+8))>1) continue
    water.quad(0x164070,point(x,z+16),point(x+16,z+16),point(x+16,z),point(x,z))
  }
  show(ctx,'yath',water,ctx.site.anchors.basin.position)
  const plants=garden(ctx),rng=random('the little farmhouses on Yath')
  for(const [x,z,plaster] of [[-223,-258,0xe1b998],[-90,-203,0xcca099],[54,-165,0xe4b680],[190,-85,0xd9bb93]]) {
    const y=ground(x,z)
    fields.box(plaster,x,y-5,z,10,9,8)
    fields.box(0xc79983,x+6.8,y-4,z+1,4,7,6)
    fields.box(0x914859,x+6.8,y+3,z+1,4.7,.61,6.8)
    fields.box(0x683433,x-2.8,y-.5,z+4.04,2.1,3.2,.21)
    fields.box(0xe4cdad,x-2.8,y+2.74,z+4.1,2.6,.23,.41)
    fields.box(0x914859,x-2.8,y+3.01,z+4.7,3.8,.25,1.91)
    fields.box(0x894337,x+6.81,y+1.34,z+4.11,2.61,1.16,.11)
    fields.box([0xffc782,1],x+6.81,y+1.47,z+4.21,2.24,.89,.11)
    for(const s of [-1,1]) {
      fields.box(0x914859,x-2.8+1.56*s,y-1,z+5.37,.16,4.17,.16)
      const side=at(x+s*5,y,z,s*half)
      for(const u of [-2,1.72]) {
        fields.box(0x593447,u,1.27,0,1.63,1.73,.26,side)
        fields.box([0xeeaf51,1],u,1.42,.16,1.33,1.43,.13,side)
        fields.box(0x5b423b,u,1.42,.23,.13,1.46,.17,side)
        fields.box(0xc58c6d,u,1.06,.19,2.1,.25,.54,side)
      }
      fields.box(0x714343,x,y+3.74,z+s*4.19,10.6,.26,.43)
    }
    for(const s of [-1,1]) {
      fields.quad(0x984439,[x-5.8,y+4,z+4.6*s],[x+5.8,y+4,z+4.6*s],[x+5.8,y+6.6,z],[x-5.8,y+6.6,z])
      fields.face(0xd7a281,[[x+s*5,y+4,z+4.66],[x+s*5,y+4,z-4.66],[x+s*5,y+6.66,z]])
      for(const k of [-3,0,3]) {
        if(k===-3 && s>0) continue
        fields.box(0x503643,x+k,y+1.48,z+s*4,1.4,1.51,.31)
        fields.box([0xffb669,1],x+k,y+1.6,z+s*4.19,1.14,1.29,.1)
      }
    }
    fields.box(0x914859,x,y+6.48,z,11.82,.32,.44)
    for(const s of [-1,1]) fields.box(0x683433,x,y+3.82,z+s*4.51,11.78,.245,.27)
    fields.box(plaster,x+2.6,y+4,z,1.3,3,1.2)
    fields.box(0x8a4533,x+2.6,y+7,z,1.51,.32,1.41)
    solid(body,x,y-4,z,10,8,8)
    solid(body,x+6.8,y-4,z+1,4,7.52,6)
    far.box(0xd58568,x,y-3,z,14,9,9)
    for(let i=0;i<6;i++) for(let j=0;j<4;j++) {
      const u=x+i*6.8-18+rng(),v=z-j*6.1-9+rng()
      if(highway(u,v)<6 || ground(u,v)<1) continue
      plants.add('orange',u,ground(u,v)-.17,v,rng()*6,.69+rng()*.46)
    }
  }
  show(ctx,'orchards',fields)
  // The northern flows of Ngranek end in buttresses on the lake bed.
  const headland=new Mass(),talus:Bed={}
  headland.ridge(144,(u,t)=>{
    const x=-404+409*u
    const h=(189+32*Math.sin(x*.087)+19*Math.cos(x*.31))*Math.min(1,.18-x/126)
    return [x,-46+t*(h+46),-34+8*Math.sin(x*.047)+t*32]
  },28,17)
  for(let i=0;i<14;i++) {
    const x=-391+27*i,z=-57+8*Math.sin(x*.047)-6*rng()
    const w=7+7*rng(),h=(26+72*rng())*Math.min(1,-x/78)
    headland.spur(x,-15,z,w,h,w*1.18,.38*Math.sin(i),i)
  }
  // The end of the lake looks on the eastern return of the same cliffs.
  // Bare knobs slope into a low skirt of skerries toward the open basin.
  headland.ridge(116,(u,t)=>{
    const z=28+286*u, h=171+46*Math.sin(z*.109)+24*Math.cos(z*.32)
    return [55+7*Math.sin(.069*z)-31*t,-42+(h+42)*t,z]
  },24,9)
  for(let i=0;i<11;i++) {
    const z=39+25*i, x=72+8*Math.sin(.069*z)
    headland.spur(x,-11,z,10+7*rng(),38+42*rng(),13,-.81,2*i,14)
  }
  for(let i=0;i<18;i++) {
    const x=-315+16*i, z=-68+9*Math.sin(x*.047)+4*rng()
    headland.spur(x,-12,z,6+5*rng(),15+22*rng(),8+7*rng(),.28,x,12)
  }
  headland.emit(ctx,'headlands')
  ctx.collider('headlands',headland.geometry())
  for(const [x,z] of [[-329,-109],[-292,-148],[-177,-146],[-126,-140],[102,-70],[118,22],[161,46],[211,78],[239,92]]) {
    for(let i=0;i<21;i++) {
      const u=x+rng()*26,v=z+rng()*21, y=ground(u,v)
      if(y>5 || y< -8 || highway(u,v)<10) continue
      const w=i<4?3+5*rng():.25+2.4*rng()**2
      const name=pick(i<4?boulders:w>1?slabs:stones,rng)
      drop(talus,name,seat(name,u,y-.08*w,v,w,rng))
      if(i<4) far.lathe(0x867d73,u,v,[[y-w,w],[y+w*.72,.5*w]],5)
    }
  }
  for(let i=0;i<290;i++) {
    const x=-260+380*rng(),z=-185+.3*(x+167)+34*rng(),y=ground(x,z)
    if(y< -1 || highway(x,z)<6) continue
    const w=.13+1.31*rng()**4,name=pick(w>.54?slabs:stones,rng)
    drop(talus,name,seat(name,x,y-.12*w,z,w,rng))
  }
  scatter(ctx,talus,{prefix:'littoral-',cellSize:158,tint:.76})
  for(let x=-264;x<=345;x+=3.7) {
    const z=Array.from({length:72},(_,i)=>i*4-214).find(z=>ground(x,z)<.43 && ground(x,z-4)>=.43)
    if(z===undefined || highway(x,z)<11) continue
    for(let k=0;k<4;k++) {
      const u=x+rng()*3,v=z-rng()*5,h=ground(u,v)
      if(h>-.11 && h<1.44) plants.add('reeds',u,h-.09,v,rng()*6,.64+rng())
    }
  }
  plants.bake()
  ctx.collider('banks',body.geometry())
  skyline(ctx,far)
}
