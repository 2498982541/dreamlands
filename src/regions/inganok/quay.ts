import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { Body, Onyx, pose, emit, rough, basalt, ink, inlaid, trim, gold, timber, sides } from '../_kit-onyx/carving.ts'
import { tavern, cask } from '../_kit-onyx/inn.ts'
import type { Quarters } from '../_kit-onyx/quarters.ts'
import { quay, shrine } from './plan.ts'

export function docks(ctx:BakeContext,b:Body,houses:Quarters) {
  const stone=new Onyx(1),cargo=new Onyx(1),inn=new Onyx(1),rng=random('Onyx awaiting shipment')
  stone.slab(basalt,0,-6.174,-28,194,6.174,22.16,.164)
  stone.slab(trim,0,-.264,-28,194.25,.31,22.35,.076)
  b.box(0,quay-6.1,156,194.06,6.146,22.35)
  // The gangway's planks lie at the height of the quay: the middle pier may not stand over them.
  stone.slab(ink,0,-5.21,-.955,15.21,5.214,32.451,.128)
  stone.slab(inlaid,0,-.223,-.954,15.31,.231,32.411,.061)
  b.box(0,quay-5,183.046,15.287,5,32.38)
  for(const s of sides) {
    const x=s*69
    stone.slab(basalt,x,-3.31,-46,28,3.374,15,.175)
    b.box(x,quay-3.34,138,28,3.39,15)
    stone.slab(basalt,s*92,-7.57,-6,8.53,9.019,61,.339)
    b.box(s*92,quay-7.57,178,8.53,9.019,61)
    for(let i=0;i<7;i++) {
      const z=-10+4*i
      stone.turn(rough,s*7.053,z,[[0,.401],[.68,.318],[.812,.459],[.964,.249],[.964,0]],10)
      stone.ring(gold,s*7.053,.63,z,.393,.149,10)
    }
    for(let j=0;j<3;j++) houses.add(s*(32+j*18),quay+.042,142,0,j%2,.793)
    for(let i=0;i<5;i++) {
      const x=s*(19+i*12.5)
      for(let j=0;j<4;j++) {
        const u=x+2.87*(j%2),z=162.46-2.477*Math.floor(j/2)
        const count=1+Math.floor(rng()*3)
        for(let k=0;k<count;k++) {
          cargo.slab(s>0?(j%2?rough:inlaid):timber,u,.049+1.14*k,z,2.673,1.139,2.067,.12)
          if(s<0) for(const t of sides) cargo.box(ink,u+.86*t,.077+1.14*k,z,.145,1.151,2.08)
        }
        b.box(u,quay,z,2.673,count*1.14,2.08)
      }
      for(let j=0;j<3;j++) cask(cargo,x+5+.948*j,.046,161.4+.519*rng(),.974)
      b.box(x+5.94,quay,161.655,2.926,1.13,1.264)
    }
    tavern(inn,b,s*16,quay,139,0)
  }
  emit(ctx,'floor-flagstones-quay',stone,[0,quay,184])
  emit(ctx,'freight',cargo,[0,quay,0])
  emit(ctx,'sea-taverns',inn)
  const miners=new Onyx(2)
  tavern(miners,b,71,shrine,-103,Math.PI/2)
  emit(ctx,'miners-tavern',miners)
  const cap=new Onyx()
  for(const s of sides) cap.at(pose(s*5.962,quay,182),()=>{
    cap.turn(basalt,0,0,[[0,.694],[.372,.671],[.55,.357],[2.753,.246],[2.967,.609],[3.262,.683]],10)
    cap.oval(0xff9941,0,3.54,0,.447,.773,.447,10)
    cap.point(0,4.018,0,.688)
    b.post(s*5.962,quay,182,.56,3.75)
  })
  emit(ctx,'harbour-lamps',cap)
}
