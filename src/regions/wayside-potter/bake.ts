import { CylinderGeometry } from 'three'
import { build, Piece, pose, sides } from '../_kit-wayside/model.ts'
import { brass, oak, pot, stack, table } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

export const bake=build(w=>{
  const f=w.part('kiln')
  f.of('brick',()=>{
    f.turn(0xb87350,-3.72,-2.62,[[-.54,2.68],[1.21,2.68],[2.31,2.4],[3.38,2.12],[4.17,1.58],[4.42,.93],[4.43,0]],18)
    f.arch(0xe6a56a,-3.72,1,.01,1,1.16,.35,1.46,16)
    for(const s of sides)f.block(0xc38767,-3.72+s*1.17,-.49,0,.38,1.51,1.47)
  })
  stack(f,-3.72,4.21,-2.62,2.53,1)
  w.solids.push(new CylinderGeometry(2.64,2.64,4,20).translate(-3.72,1.51,-2.62))
  w.actor('light',g=>{
    g.box(0xff7b19,-3.72,-.24,.17,2.08,1.31,.14)
    g.arch(0xff8225,-3.72,1,.16,.01,.26,.99,.12,14)
    for(let j=0;j<8;j++)g.rod(0xffc145,[-4.54+j*.23,.12,.46],[-4.47+j*.23,.58+w.rand()*.91,.38],.16,.019)
  })
  f.at(pose(4.12,0,-4.55,-.33),()=>table(f,5.16,1.49))
  w.solid(4.12,0,-4.55,5.16,.97,1.49,-.33)
  const jar=new Piece('water-jar'),shelf=pose(4.12,.93,-4.55,-.33)
  pot(jar,0,0,0,1,0xcb8559)
  jar.of('turquoise',()=>jar.turn(0x588e80,0,0,[[.6,.41],[.78,.44],[.86,.44]],16))
  const pots=[pose(-5.92,0,.91,.73,1.22),pose(-5.32,0,1.69,-.44,.84),pose(-6.48,0,1.93,.19,.7)]
  for(let i=0;i<5;i++)pots.push(shelf.clone().multiply(pose(i-2,0,0,w.rand(),.56+w.rand()*.72)))
  w.repeat('water-jar',jar,pots)
  f.of('oak',()=>f.turn(oak,1,0,[[-.51,.89],[.14,.86],[.23,.43],[1,.26],[1,.01]],14))
  w.solid(1,-.32,0,1.49,1.54,1.48)
  w.actor('wheel',g=>{
    g.of('oak',()=>g.turn(oak,0,0,[[.82,0],[.86,1.46],[1.06,1.51],[1.1,0]],22))
    pot(g,0,1.1,0,1.36,0xbc794d)
    for(let j=0;j<5;j++){
      const m=pose(0,0,0,1.257*j).multiply(pose(0,3.57+j*.48,1.86+j*.36,.42,1.11))
      g.at(m,()=>{
        pot(g,0,0,0,1,0xdd9e67)
        g.of('bronze',()=>g.turn(brass,0,0,[[1.26,.18],[1.31,.19]],16))
      })
    }
  },[1,0,0])
  w.distant.turn(0xb87350,-3.72,-2.62,[[-.5,2.71],[2.24,2.58],[4.51,.74],[7.3,.47]],12)
  w.distant.turn(oak,1,0,[[-.5,.61],[1.1,1.3],[1.16,.43],[3,.43]],10)
})
