import type { Bake } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { escarpment, scree } from '../sarkomand/crags.ts'
import { circle, pose, sides, Stone, tau } from '../sarkomand/masonry.ts'
import { doorway, soffit, spiral } from '../sarkomand/spiral.ts'
import { outer } from '../../routes/sarkomand/well.ts'
import type { Vec3 } from '../../core/frames.ts'
import { Matrix4 } from 'three'
import { arch } from './site.ts'

export const inputs=['src/regions/sarkomand/{spiral,masonry,crags}.ts','src/routes/sarkomand/well.ts']

export const bake:Bake=async ctx=>{
  const g=new Stone(),body=new Stone(),sky=new Stone()
  spiral(ctx,body)
  const rng=random('into the abyss')
  const {peak,emit}=escarpment(ctx,body,sky)
  for(let i=0;i<24;i++){
    const a=tau*(i+.41)/24
    const [x,,z]=circle(a,23)
    if(Math.abs(x-7)<11 && z<0) continue
    peak(x-7,-4,z,7.5,9,41+41*rng(),a,i%2===0)
  }
  for(const s of sides) {
    for(let i=0;i<9;i++) peak(s*(24+rng()*16),-4,-32-i*5,6,8,12+27*rng(),.46,i%3===0)
    peak(s*11.65,-3,-9.6,7,7.4,29+18*rng(),s*.22,true)
    for(const cut of [body,g]){
      cut.frame=pose(0,0,-10)
      cut.block(s*5.03,-1,0,3.48,5,9.15,.73,.22)
      cut.block(s*5.03,3.72,0,3.77,1.22,9.53,.9,.18)
      cut.block(s*6.12,4.72,0,2.4,8.15,9.17,.82,.16)
      cut.frame=pose(s*5.65,0,-14.49)
      cut.block(0,-.62,0,4.51,1.86,4.54,.86,.29)
      cut.turn([[2,1.16],[2,1.51],[1.54,1.75],[1.34,10.7],[1.8,11.3],[1.9,11.7]],.88,12)
      cut.block(0,11.63,0,4.15,1.21,4.25,.93,.21)
      cut.block(0,12.71,0,3.57,s>0?2.9:4.32,3.81,.81,.17)
      cut.frame=pose(0,0,-10)
    }
  }
  for(const cut of [body,g]){
    cut.arch(3.35,4.46,3.2,1.94,9.51,.81)
    cut.arch(3.23,4.46,3.1,.54,10.87,.96)
    cut.block(0,9.28,-4.81,14.58,1.25,2.21,.82,.14)
    cut.block(0,9.17,0,12.83,4.81,9.2,.68,.26)
    cut.frame=pose(-7,0,0)
    // The casing is whole above the vault of the way out and open below it.
    cut.arc([[11.36,9.3],[11.36,69]],.61,54)
    cut.arc([[9.5,5.28],[10,5.12],[11,6],[11.36,9.3]],.61,54,doorway[1],tau+doorway[0])
    cut.arc([[11.36,-1],[11.36,9.3]],.57,52,doorway[1],tau+doorway[0])
    // East of the axis the shaft stands back from the arch. Carry its vault and its jamb to the wall.
    cut.frame=new Matrix4()
    const wall=(x:number)=>-Math.sqrt(Math.max(0,outer**2-(x+7)**2)), corner=[-7+outer*Math.sin(doorway[0]),outer*Math.cos(doorway[0])] as const
    const edge=(x:number)=>x<corner[0]?wall(x):corner[1]+(x-corner[0])/(3.33-corner[0])*(-5.5-corner[1])
    const across=Array.from({length:19},(_,i)=>.5+2.83*i/18)
    const near=across.map((x):Vec3=>[x,soffit(x),edge(x)]),rear=across.map((x):Vec3=>[x,soffit(x),-5.5])
    cut.strip([rear,near],.7,false)
    const jamb=across.filter(x=>x>=corner[0]-.01)
    cut.strip([jamb.map((x):Vec3=>[x,soffit(x)+.05,edge(x)]),jamb.map((x):Vec3=>[x,-.2,edge(x)])],.7,false)
  }
  g.emit(ctx,arch)
  const floor=new Stone()
  floor.frame=pose(-7,0,0)
  floor.turn([[12,-1.3],[12,-.19],[11.88,.042]],.46,40)
  floor.frame=pose(0,0,-28.2)
  floor.block(0,-1.82,8.6,14.8,1.87,23.8,.45,.35)
  // The road does not stop at a line. Slab after slab is missing, then the rock has it.
  const lost=random('the road ends')
  for(let j=0;j<13;j++) for(let i=0;i<6;i++) {
    const gone=(j+1.6*Math.abs(i-2.5)/2.5)/14
    if(lost()<gone*1.15) continue
    const m=pose(-6.15+i*2.46+(lost()-.5)*.5*gone,-.34-.10*gone*lost(),-32.6-j*2.42+(lost()-.5)*.5*gone,(lost()-.5)*.34*gone)
    m.multiply(new Matrix4().makeRotationX((lost()-.5)*.09*gone)).multiply(new Matrix4().makeRotationZ((lost()-.5)*.09*gone))
    floor.frame=m
    floor.block(0,0,0,2.42-.3*lost()*gone,.39,2.38-.3*lost()*gone,.36+.13*lost(),.06)
  }
  floor.emit(ctx,'architecture-flagstones')
  scree(ctx,Array.from({length:56},(_,i)=>[(i%2?1:-1)*(7.8+13*rng()),0,-12-49*rng()]))
  emit()
  body.solid(ctx,'outlet')
  sky.horizon(ctx)
}
