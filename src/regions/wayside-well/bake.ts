import { CylinderGeometry } from 'three'
import { grove } from '../_kit-wayside/growth.ts'
import { build, pose, sides, tau } from '../_kit-wayside/model.ts'
import { chair, brass, lamp, oak, pot, stone, table } from '../_kit-wayside/joinery.ts'
export { inputs } from '../_kit-wayside/model.ts'

export const bake=build(w=>{
  const f=w.part('well-mouth')
  f.of('dryStone',()=>f.turn(0xab9b82,0,0,[[-.6,3.24],[.4,3.22],[.51,3],[1.22,3],[1.34,3.22],[1.51,3.21],
    [1.56,3.16],[1.56,2.54],[1.51,2.48],[.12,2.48]],32))
  w.solids.push(new CylinderGeometry(3.19,3.19,1.9,32).translate(0,.61,0))
  for(const s of sides)f.of('oak',()=>{
    f.block(oak,s*2.84,.9,0,.52,5.59,.55)
    f.beam(oak,[s*2.85,4.67,0],[s*1.62,6.18,0],.24)
    f.rod(0x673c26,[3.25*s,4.69,-.24],[3.25*s,4.69,.95],.12)
  })
  f.of('oak',()=>{
    f.block(oak,0,5.98,0,6.57,.55,.51)
    f.rod(0x65442f,[-3.58,4.72,0],[3.55,4.72,0],.18,.18,12)
    f.rod(oak,[-.63,4.72,0],[.63,4.72,0],.4,.4,20)
  })
  f.of('turquoise',()=>f.turn(0x549c97,0,0,[[6.38,0],[6.38,4.17],[6.61,4.16],[6.67,3.41],[7.3,2.73],[8.2,1.34],[9.09,.38],[9.26,.28]],8))
  f.of('bronze',()=>{
    f.turn(brass,0,0,[[9.16,.31],[9.48,.47],[9.72,.14],[10.25,0]],12)
    for(let j=0;j<8;j++) f.at(pose(0,0,0,j*tau/8),()=>f.rod(brass,[0,6.64,3.5],[0,9.23,.23],.085))
    f.rod(brass,[0,4.7,.38],[0,3.79,.11],.061)
    f.hoop(brass,0,3.48,.11,.41,.054)
    f.turn(0xb0834f,0,.11,[[2.76,.33],[3.47,.46],[3.55,.42],[3.55,.36],[2.89,.26]],14)
  })
  f.at(pose(0,.23,-.33),()=>table(f,2.16,1.24))
  f.at(pose(-1.24,.23,-.34,1.15),()=>chair(f))
  pot(f,.72,1.16,-.33,.42,0xaf6c44)
  f.of('trim',()=>f.turn(stone,-.62,-.22,[[1.17,.15],[1.22,.31],[1.23,.29],[1.19,.18],[1.19,0]],14))
  w.actor('light',g=>lamp(f,g,0,1.64,-.62,1.27))
  w.actor('glass',g=>{
    g.turn(0x65dbc2,0,0,[[.25,2.56],[.29,0]],32)
    for(let i=0;i<3;i++)g.at(pose(0,0,0,tau*i/3),()=>{
      g.tube(0xa9ffeb,[[2.08,.25,0],[2.21,.77,0],[2.13,1.62,0],[1.78,2.19,0],[1.21,2.58,0],[0,2.81,0]],t=>.18-.09*t,9)
      for(let j=0;j<7;j++) g.oval(0xe0fff8,2.05-j*j*.023,.71+j*.29,.17+w.rand()*.22,.057,.1,.057)
    })
  })
  grove(w,[['elm',-5,-4,.88],['hawthorn',-5,-1,1.5],['rose',4,-2,1.6]])
  w.distant.turn(stone,0,0,[[-.4,3.1],[1.46,3.1],[1.46,0]],12)
  for(const s of sides)w.distant.box(oak,s*2.84,0,0,.52,6.48,.54)
  w.distant.turn(0x549c97,0,0,[[6.38,4.17],[9.82,0]],8)
})
