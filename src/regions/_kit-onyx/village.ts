import type { BakeContext } from '../../core/site.ts'
import { Body, Onyx, horizon, emit, pose, rough, trim, inlaid, wall, sides } from './carving.ts'
import { Quarters } from './quarters.ts'
import { dome } from './roofs.ts'
import { arcade } from './arches.ts'
import { tavern, cask } from './inn.ts'
import { cart, pave, wares } from './paving.ts'
import { quarryFork, selarn } from './towns.ts'
import { random } from '../../core/random.ts'

export function village(ctx:BakeContext,urg:boolean) {
  const b=new Body(),houses=new Quarters(b),court=new Onyx(1),street=new Onyx(1),hotel=new Onyx(1),far=new Onyx(3)
  const z=urg?32:0,x=urg?-4.5:0
  pave(ctx,b,urg?quarryFork:selarn)
  for(let j=0;j<4;j++) court.at(pose(x,0,z,j*Math.PI/2),()=>{
    court.at(pose(0,0,7.244),()=>arcade(court,14.528,3.587,4.263,1.128))
    court.pillar(6.684,0,7.111,.585,3.696)
    court.slab(inlaid,6.712,0,7.156,2.345,.818,2.349)
    court.point(6.739,9.5,7.148,.926)
  })
  for(const s of sides) for(const t of sides) b.box(x+s*6.813,0,z+t*6.867,2.43,9.54,2.43)
  court.slab(trim,x,9.115,z,16.562,.376,16.576)
  court.at(pose(x,0,z),()=>dome(court,7.233,12.943,2))
  far.box(wall,x,0,z,15,9.4,15)
  far.turn(wall,x,z,[[9.24,7.18],[14.37,7.266],[20.1,0]],10)
  for(const s of sides) {
    const house=(x:number,z:number,id:number,k:number)=>{
      houses.add(x,0,z,s>0?Math.PI:0,id,k)
      far.box(rough,x,0,z,13*k,7*k,11*k)
      far.turn(trim,x,z,[[7*k,5*k],[10*k,5.37*k],[14*k,0]],8)
    }
    for(const [i,u] of [-53,-36,-19,18,36,53].entries()) {
      if(s===1&&u===-19) continue
      house(u,z+16.18*s,(i+(s+1))%3,.785+.038*i)
      if(!urg&&i%3!==1) house(u,37.217*s,i%2,.929)
    }
    for(let j=0;j<9;j++) {
      const u=26+j*3.89
      street.slab(rough,s*u,0,z-7.919,3.153,.867,2.877)
      street.slab(j%3?trim:inlaid,s*u,.837,z-7.919,3.126,.852,2.874)
      b.box(s*u,0,z-7.919,3.124,1.72,2.877)
      if(j%2) cask(street,s*u,.018,z+6.828,1.26)
    }
  }
  const rng=random(ctx.site.id+' wares')
  cart(street,b,14.2,-.12,z+4.3,Math.PI/2-.04,true)
  cart(street,b,-31.5,-.12,z-4.4,-Math.PI/2+.16,false)
  if(!urg) cart(street,b,47,-.12,z+3.9,-Math.PI/2+.07,true)
  // Before the house fronts, never in the lanes between them.
  for(const [u,v,a] of [[31.8,8.3,.04],[39.8,8.5,-.06],[-32.2,8.4,Math.PI-.03],[-40.1,8.3,.05],[10.9,-8.7,1.5],[61.2,8.1,.1]])
    wares(street,b,u,z+v,a,rng)
  tavern(hotel,b,-19,0,z+16.184,Math.PI)
  emit(ctx,urg?'urg-town':'selarn-dome',court)
  emit(ctx,urg?'urg-tavern':'selarn-tavern',hotel)
  emit(ctx,'caravan-yard',street)
  houses.bake(ctx)
  b.bake(ctx)
  horizon(ctx,far)
}
