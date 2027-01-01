import { CylinderGeometry } from 'three'
import { build, pose, sides, tau, type Piece } from '../_kit-wayside/model.ts'
import { brass, post, stone } from '../_kit-wayside/joinery.ts'
import { goods } from '../_kit-middle/houses.ts'
export { inputs } from '../_kit-wayside/model.ts'

function zodiac(f:Piece,r:number,b:number,c:number) {
  f.of('bronze',()=>{
    f.hoop(c,0,0,0,r,b,56)
    f.hoop(c,0,0,0,r-.33,b*.57,56)
    for(let j=0;j<24;j++)f.at(pose(0,0,0).makeRotationZ(j*tau/24),()=>{
      f.block(c,0,r-.37,0,j%3?.086:.17,.39,.14)
      if(j%3===0)f.turn(c,0,0,[[r,.14],[r+.19,.09],[r+.32,0]],8)
    })
  })
}

export const bake=build(w=>{
  const f=w.part('astrolabe')
  f.of('turquoise',()=>f.turn(0x629995,0,0,[[-.5,4.86],[-.04,4.86],[.16,4.42],[.16,0]],32))
  f.of('trim',()=>f.turn(stone,0,0,[[.1,1.81],[.54,1.5],[.72,1],[1.14,.65],[1.4,1.2],[1.54,1.2],[1.54,0]],12))
  f.of('bronze',()=>{
    f.rod(brass,[0,1.46,0],[0,5.1,0],.26,.17,12)
    f.rod(brass,[-4.9,5.1,0],[4.9,5.1,0],.14,.14,10)
  })
  for(const s of sides) {
    f.of('trim',()=>post(f,s*4.36,0,0,4.86,.53))
    f.of('bronze',()=>f.hoop(brass,s*4.36,5.12,0,.45,.13))
    w.solid(s*4.36,0,0,.98,5.6,.98)
  }
  w.solids.push(new CylinderGeometry(4.42,4.86,.2,32).translate(0,.06,0))
  w.solid(0,0,0,2.47,1.5,2.5)
  w.actor('ecliptic',g=>{
    zodiac(g,3.7,.149,brass)
    g.of('turquoise',()=>g.oval(0x5d9c91,0,3.29,0,.44,.44,.44,18))
  },[0,5.1,0])
  w.actor('moon',g=>{
    zodiac(g,2.73,.11,0xaec4ce)
    g.of('trim',()=>g.oval(0xe0d4b9,2.62,0,0,.56,.56,.56,18))
  },[0,5.1,0])
  w.actor('light-sun',g=>{
    g.oval(0xffa735,0,0,0,1,1,1,24)
    for(let j=0;j<16;j++)g.at(pose(0,0,0).makeRotationZ(j*tau/16),()=>{
      g.turn(0xffc555,0,0,[[.91,.14],[1.26,.12],[j%2?1.41:1.79,0]],7)
    })
  },[0,5.1,0])
  goods(w,'bench',[pose(-5.42,0,3.46,2.36),pose(5.42,0,-3.46,-.78)])
  for(const s of sides)w.solid(s*5.42,0,-s*3.46,1.97,.56,.62,-.78)
  w.distant.turn(stone,0,0,[[-1,1.65],[1,.66],[5,.4]],8)
  w.distant.oval(0xffb54c,0,5.1,0,1.2,1.2,1.2,12)
  for(const s of sides) {
    w.distant.box(stone,s*4.3,-1,0,.89,6,.89)
    w.distant.tube(brass,Array.from({length:19},(_,i)=>[s*3.66*Math.sin(i*tau/36),5.1+3.66*Math.cos(i*tau/36),0]),()=>.22,5)
  }
})
