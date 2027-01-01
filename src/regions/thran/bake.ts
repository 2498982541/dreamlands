import { Matrix4 } from 'three'
import type { Vec3 } from '../../core/frames.ts'
import type { Bake } from '../../core/site.ts'
import { jets, type Arc } from '../_kit-oukranos/jet.ts'
import { random } from '../../core/random.ts'
import { horizon, repeat, tau } from '../_kit-coast/form.ts'
import { Body, Stone, white, gilding, pearl, pose, sides } from '../_kit-oukranos/stone.ts'
import { gardenLands } from '../_kit-oukranos/garden.ts'
import { market } from '../_kit-oukranos/market.ts'
import { polar } from '../_kit-west/plan.ts'
import { wall } from './wall.ts'
import { paving, mosaic } from './paving.ts'
import { copies, Pearl } from '../_kit-pearl/stone.ts'
import { traders, guard } from './quay.ts'
import { gardens } from './gardens.ts'
import { towers } from './towers.ts'
import { districts,gate,inner,outer } from './plan.ts'
import { inputs as kit } from '../_kit-oukranos/stone.ts'

export const inputs=[...kit,'src/regions/_kit-pearl/*.ts','src/regions/_kit-rock/*.ts']

function fountain() {
  const m=new Stone('lilies')
  m.turn(pearl,0,0,[[-.32,4.31],[.13,4.31],[.18,4.24],[.18,3.96],[.33,3.96],[.38,3.91],
    [.42,3.6],[.74,3.7],[.82,3.76],[.94,3.76],[.99,3.69],[.99,3.43],[.94,3.36],[.09,3.2],[.09,0]],32)
  m.inlay(1,()=>m.turn(0x5bcfcb,0,0,[[.84,3.46],[.84,0]],32))
  m.turn(white,0,0,[[.23,1.4],[1.13,1.28],[1.3,1.04],[1.57,.51],[2.1,.43],
    [2.3,.96],[2.64,1.68],[2.96,1.86],[3.06,1.85],[3.15,1.73],[3.17,.48],[3.85,.3],
    [4.18,.54],[4.52,.3],[4.78,.42],[4.86,0]],25)
  m.inlay(2,()=>m.oval(gilding,0,5,0,.27,.36,.27,12))
  return m
}

// Sixteen jets to a court, from the finial and from the bowl in turn, down into the basin.
function runlets(x:number,y:number,z:number):Arc[] {
  return Array.from({length:16},(_,j)=>({radius:.04,path:(t:number):Vec3=>{
    const u=t*(j%2?.988:.964)
    const [a,b,c]=j%2?polar(.14+2.9*u,j*tau/16,4.95+4*u-8.24*u*u):polar(1.61+1.22*u,j*tau/16,3.13+.7*u-3.17*u*u)
    return [x+a,y+b,z+c]
  }}))
}

export const bake:Bake=async ctx=>{
  const body=new Body(), skyline=new Pearl()
  const trees=gardenLands(ctx),rng=random('gardens')
  const stalls=market(ctx,body)
  // The sloping wall, its broad walk, and behind it the roofs of the lower lanes.
  skyline.turn(u=>u<.2?0x857a9e:0xcabccb,0,0,[[10,outer],[97,190],[97,inner]],16)
  // The roofs of the lower lanes climb to the middle as one mass.
  skyline.turn(u=>u<.4?0x857a96:0xb4a5b4,0,0,[[62,inner],[116,74],[136,0]],10)
  wall(ctx,body)
  paving(ctx,body)
  traders(ctx,body)
  const guards=[0,12,15].map(i=>pose(...polar(208.42,i*gate+.011,20),i*gate-.29))
  copies(ctx,'sentry',guards,guard,[0])
  towers(ctx,body,skyline)
  const m=fountain()
  const courts=[...districts().filter(p=>p.open),{x:0,y:51,z:0,a:0}]
  const seats=courts.map(({x,y,z})=>pose(x,y,z))
  copies(ctx,'lilies',seats,mosaic,[0])
  repeat(ctx,'fountain-marble',m,seats,100)
  ctx.mesh({name:'fountain-water',position:[0,0,0],geometry:jets(courts.flatMap(({x,y,z})=>runlets(x,y,z))),ink:0,tone:1},{repeated:true,authored:true})
  ctx.place('fountain-water',[new Matrix4()])
  const beds=new Stone('bowls')
  beds.turn(pearl,0,0,[[-.18,1.37],[.18,1.38],[.28,1.26],[.36,1.08],[1,1.42],[1.04,1.55],[1.18,1.55],[1.26,1.47],[1.26,1.24],[.91,1.21],[.91,0]],16)
  const planters=[]
  for(const {x,y,z,a} of courts) {
    body.post(x,y,z,3.69,.99,24)
    body.post(x,y,z,.84,4.7)
    for(const s of sides) for(const t of sides) {
      const [u,,v]=polar(10.6,a+s*(t>0?.82:2.32))
      planters.push(pose(x+u,y,z+v))
      body.post(x+u,y,z+v,1.42,1.26)
      trees.add(t>0?'cypress':'orange',x+u,y+.93,z+v,rng()*tau,.82+rng()*.23)
      for(let i=0;i<4;i++) {
        const [b,,d]=polar(.86,tau*i/4)
        trees.add('rose',x+u+b,y+1.04,z+v+d,rng()*tau,.9)
      }
    }
    for(const s of sides) {
      const [u,,v]=polar(10,a+s*1.59)
      stalls.put('bench',x+u,y,z+v,a-s*1.59)
    }
  }
  repeat(ctx,'bowl-marble',beds,planters,114)
  for(const s of sides) for(let i=0;i<4;i++) {
    const x=s*(7.4+4.6*i)
    for(const [k,name] of ['barrel','crate','sacks'].entries()) {
      stalls.put(name,x+s*k*1.13,20.05,223,rng())
      body.box(x+s*k*1.13,20,223,.78,.68,.75)
    }
  }
  gardens(ctx,trees)
  stalls.bake()
  trees.bake()
  body.bake(ctx)
  horizon(ctx,skyline)
}
