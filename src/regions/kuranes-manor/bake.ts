import { garden } from '../../flora/index.ts'
import { build, half, pi, pose, sides, type Piece, type Yard } from '../_kit-wayside/model.ts'
import { brass, lamp, stone } from '../_kit-wayside/joinery.ts'
import { goods } from '../_kit-middle/houses.ts'
import { house } from './house.ts'
import { cottage, village } from './village.ts'
import { drive, turf } from './plan.ts'
export { inputs } from '../_kit-wayside/model.ts'

function park(w:Yard,lights:Piece) {
  const f=w.part('garden'),grown=garden(w.ctx),r=w.rand
  const lodge=pose(-8.4,drive(32),32,-half)
  f.at(lodge,()=>cottage(f,1,0xe19c7a,0x5d6548,true))
  w.solid(-8.4,drive(32)-2.2,32,6,7.1,7)
  function wall(x:number,z:number,length:number,yaw=0) {
    f.at(pose(x,0,z,yaw),()=>{
      f.of('dryStone',()=>f.block(0xc7b9a7,0,-.61,0,length,1.79,.68))
      f.of('trim',()=>f.block(0xe9d3c2,0,1.15,0,length+.14,.24,.82))
    })
    w.solid(x,-.53,z,length,1.91,.68,yaw)
  }
  // The diagonal leaves room for the older hill road behind the north-west corner.
  wall(-4.55,-16,4.9)
  wall(-11.5,-11.2,Math.hypot(9,9.6),Math.atan2(9.6,9))
  wall(-16,2.2,17.2,half)
  wall(9,-16,13.8)
  wall(16,1.1,19.4,half)
  for(const s of sides){
    const x=3*s,z=32,y=drive(32)
    f.of('brick',()=>f.block(0xd69780,x,y-1,z,1.13,4.4,1.08))
    f.of('trim',()=>{
      f.block(stone,x,y-.24,z,1.37,1.16,1.27)
      f.block(stone,x,y+3.31,z,1.42,.34,1.38)
      f.turn(stone,x,z,[[y+3.64,.61],[y+4,.21],[y+4.23,.29],[y+4.46,0]],12)
    })
    w.solid(x,y-.73,z,1.13,4.1,1.08)
    f.of('iron',()=>f.at(pose(x-s*.54,y+.41,z,-s*1.35),()=>{
      for(let i=0;i<9;i++) {
        const u=i*.27,h=1.8+(2-u)**2*.19
        f.rod(0x4d4344,[s*u,0,0],[s*u,h,0],.047)
        f.turn(brass,s*u,0,[[h,.044],[h+.09,.098],[h+.28,0]],6)
      }
      for(const k of [0,1.54]) f.block(0x403a43,s*1.08,k,0,2.25,.081,.106)
    }))
    lamp(f,lights,x,y+2.54,z+.81,1.33)
    for(let i=0;i<7;i++) {
      const a=s*(3.4+2.12*i)
      if(s>0||i===0||i>4) grown.add('hawthorn',a,y-.33,32,r()*pi,1.22)
    }
    for(let i=0;i<10;i++) {
      const z=9.9+i*2.07
      grown.add('hawthorn',s*16,drive(z)-.23,z,r()*pi,.88+r()*.21)
    }
    wall(s*9,24,13.8)
    for(const x of [5.8,12]) for(const z of [10.5,21.5]) {
      f.of('dryStone',()=>f.block(0xc7c3af,s*x,-.39,z,2.5,.84,1.57))
      for(let j=0;j<5;j++) grown.add('rose',s*x+r()*1.7-.85,.43,z+r()-.5,r()*pi,.73)
    }
    for(let j=0;j<42;j++) grown.add(j%4?'lavender':'iris',s*(4+8*r()),0,11+10*r(),pi*r(),1.2)
  }
  f.of('flagstones',()=>f.block(0xdccac2,0,-.43,15.61,3.53,.5,18.36))
  f.of('bronze',()=>{
    f.rod(brass,[2.86,drive(32)+2.2,32],[1.94,drive(32)+2.2,32],.08)
    f.at(pose(2.18,drive(32)+1.95,32),()=>{
      f.turn(brass,0,0,[[-.44,.29],[-.39,.32],[-.26,.21],[.05,.14],[.08,.05],[.24,.05]],12)
      f.rod(brass,[0,-.17,0],[0,-.56,0],.044)
    })
  })
  for(const [x,z,size] of [[-12,42,1.1],[8,38,.95],[18,19,1],[-15,15,.84],[-25,-11,1.2],[-18,-19,.86],[10,-19,.94],
    [-24,46,1.05],[-31,57,.9],[-40,43,1.03],[-52,56,.86],[-54,46,1.08],[-10,55,.93],[32,6,.73],[38,-1,.95],
    [42,11,.89],[48,18,1.18],[71,10,.66],[74,-5,1.08],[33,-26,.78]]){
    grown.add(r()>.45?'oak':'elm',x,turf(x,z)-.29,z,pi*r(),size)
  }
  for(let j=0;j<65;j++) {
    const z=25+21*r(),x=(4+8*r())*(j%2?1:-1)
    grown.add('meadow',x,turf(x,z),z,r()*pi,1.16)
  }
  goods(w,'bench',[pose(-13,0,16,half),pose(13,0,16,-half),pose(12,0,-14,.28)])
  grown.bake()
}

export const bake=build(w=>{
  w.actor('candlelight',lights=>{
    house(w,lights)
    village(w,lights)
    park(w,lights)
  })
})
