import type { Bake } from '../../core/site.ts'
import { at, Body, inputs as common, pose, Relief, skyline, solid, scree, type P } from '../pnath/relief.ts'
import { ladder } from '../pnath/ladder.ts'
import { brink } from '../pnath/plan.ts'
import { plain, warrens } from './plain.ts'
import { ghoul } from './ghoul.ts'
import { crag } from '../pnath/crag.ts'
import { random } from '../../core/random.ts'
import { boulders as shapes, drop, pick, scatter, seat, slabs, type Bed } from '../_kit-rock/rocks.ts'

export const inputs=[...common,'src/regions/pnath/ladder.ts','src/regions/ghoul-crag/{ghoul,plain}.ts']
const {sin,cos,PI}=Math

// Vault and outside meet at a broken lip, with daylight through the far end.
function burrow(s:Relief) {
  const rng=random('burrow'),shift=Array.from({length:9},()=>rng()-.5)
  const point=(a:number,v:number,inner:boolean):P=>{
    const t=sin(v*PI)**.63, plate=Math.floor(a*2.7+shift[Math.floor(v*4.9)]*2), tier=Math.floor(v*7.5)
    const chip=.55*sin(plate*7.3+tier*2.1)+.30*sin(plate*3.1+tier*5.7)
    const w=3.86+.30*sin(7*a+.8*sin(9*v))+.14*cos(14*a-4*v)
    const r=w+(inner?-.39*t:(5.9+1.25*chip)*t+.35*chip)
    return [r*cos(a),-.86+r*sin(a)*(1.12+.1*cos(v*10)+(inner?0:.12*chip)),10-20*v+(inner?.5:1)*sin(a*4+2*v)+.4*chip]
  }
  for(const inner of [false,true]) s.grid(54,34,(u,v)=>point((inner?u:1-u)*PI,v,inner),inner?.42:.72)
}

export const bake:Bake=async ctx=>{
  const body=new Body(),horizon=new Relief(),den=new Relief(),edge=new Relief()
  const dust=new Relief()
  dust.grid(106,104,(u,v)=>{
    const x=(u-.41)*257,z=26+11*Math.exp(-.006*x*x)-v*192
    return [x,.028+.009*sin(x*2.33+z)*sin(z*1.31-x),z]
  },.25)
  dust.emit(ctx,'ground-ash')
  burrow(den)
  den.instances(ctx,'burrows',warrens.map(([x,z,a])=>pose(x,0,z,a)),1,92)
  for(const [x,z,a] of warrens) {
    const f=at(x,0,z,a)
    for(const k of [-1,1]) for(let i=0;i<5;i++)
      solid(body,k*(5.2+sin(i*.79)*2.21),-1,8-4*i,4.23+4*sin(i*.79),6,4,f)
    horizon.rock(x+2,8,9,9,10,f)
  }
  for(let i=0;i<3;i++){
    const s=new Relief(),h=i===1?1.56:1.12
    s.block(0,-.37,0,1.31,.53,.62,.072)
    s.block(0,.11,0,1.08,h,.26,.055)
    const crest=Array.from({length:17},(_,j)=>{
      const a=j*PI/16
      return [cos(a)*.49,h+.084+(.35+.067*i)*sin(a),.087] as const
    })
    s.tube(crest,.091,8,.96)
    for(const side of [-1,1]){
      s.bulb(.473*side,h+.11,0,.154,.201,.145,10,.78)
      s.block(.451*side,.16,.13,.093,h-.08,.083,.019,.8)
    }
    s.face([0xffffff,0,.78],crest)
    s.face([0xffffff,0,.68],crest.slice().reverse().map(([x,y])=>[x,y,-.081]))
    s.instances(ctx,i?'salem-slate-'+i:'slate-headstones',plain.filter(t=>!t.rock && t.i%3===i)
      .map(t=>pose(t.x,0,t.z,t.yaw,t.scale,1.15*t.scale,t.scale)),1,84)
  }
  // What frost has left of the crag, heaped round the dens as well.
  const bed:Bed={},rng=random('boulders of the plain')
  for(const t of plain) if(t.rock) for(let k=0;k<3;k++) {
    const name=pick(k?[...shapes,...slabs]:shapes,rng),a=t.yaw+k*2.3,d=k*2.1*t.scale
    drop(bed,name,seat(name,t.x+d*sin(a),0,t.z+d*cos(a),(k?.5+.6*rng():1.7+.9*rng())*t.scale,rng))
  }
  for(const [x,z,a] of warrens) for(let k=0;k<26;k++) {
    const side=k%2?1:-1,name=pick([...shapes,...slabs],rng),f=at(x,0,z,a)
    const [u,,v]=f(side*(6.3+5.2*rng()),0,11-23*rng())
    drop(bed,name,seat(name,u,0,v,.5+1.5*rng()**2,rng))
  }
  scatter(ctx,bed,{prefix:'boulder-',cellSize:110,tint:.85})
  for(const t of plain) if(!t.rock) solid(body,0,-.21,0,1.27*t.scale,1.84*t.scale,.34*t.scale,at(t.x,0,t.z,t.yaw))
  scree(ctx,plain.filter(t=>t.rock || !(t.i%3)).map(t=>
    pose(t.x+(t.rock?3:.54),-.12,t.z,t.yaw,t.rock?1.62:.64)))
  edge.grid(80,46,(u,v)=>{
    const x=(u-.5)*111,q=Math.min(1,Math.abs(x)/7)
    const d=(1-v)*133
    return [x,-d-.06,brink-6.5+q*(1.7*sin(x*.43+d*.013)+.74*sin(x*1.2))+.5*sin(d*.54)]
  },(_u,v)=>.022+.33*v**5)
  // The crag breaks down in towers. Their heads carry the edge of the plain.
  for(let i=0;i<17;i++) {
    const x=(i-8)*8.3+2*sin(i*5),far=Math.abs(x)<9?1.6:-3.4
    crag({seed:'brink '+i,x,z:brink-6.2-far+1.5*sin(i*2.7),r:7.4+2*rng(),low:-140,high:-.35-.5*rng(),top:.78,sheer:2.2,beds:20,sides:5+i%3,flat:.85}).build(edge,18,t=>.12+.8*t**3)
  }
  edge.block(0,-1.02,brink-.91,7,1.05,6.95,.16,.77)
  solid(body,0,-1.02,brink-.91,7,1.05,6.95)
  edge.emit(ctx,'crag-slate')
  horizon.block(0,-37,brink-34,105,37,69,.6)
  ladder(ctx,true)
  ghoul(ctx)
  ctx.collider('plain',body.geometry())
  skyline(ctx,horizon)
}
