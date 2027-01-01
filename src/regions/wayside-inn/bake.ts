import { build, pose, sides } from '../_kit-wayside/model.ts'
import { brass, chair, iron, lamp, oak, pot, stack, stone, table } from '../_kit-wayside/joinery.ts'
import { grove } from '../_kit-wayside/growth.ts'
export { inputs } from '../_kit-wayside/model.ts'

export const bake=build(w=>{
  const f=w.part('taproom')
  f.of('flagstones',()=>f.block(stone,0,-.5,-1,10,.64,7.7))
  w.solid(0,-.5,-1,10,.64,7.7)
  f.of('brick',()=>{
    for(const s of sides) f.block(0xb67956,3.87+.9*s,0,-3.83,.41,1.96,.9)
    f.block(0xc5846b,3.87,1.92,-3.88,2.3,.43,1.08)
    f.block(0x7c503e,3.87,.13,-4.27,1.64,1.82,.37)
  })
  stack(f,3.87,2.26,-3.94,5.94)
  w.solid(3.8,0,-3.92,2.1,2.3,1.05)
  f.of('oak',()=>{
    f.block(oak,-4.7,-.65,3.27,.37,6.38,.42)
    f.block(oak,-3.28,5.25,3.27,3.56,.29,.34)
    f.beam(0x6f4834,[-4.68,3.73,3.27],[-3.34,5.29,3.27],.19)
    for(const s of sides){
      f.block(0x9c562d,s*1.41,4,-2.43,.22,3.13,.31)
      f.block(0xc08045,s*.47,4.06,-2.42,.12,3,.21)
      f.block(0x744832,0,5.47+s*1.57,-2.38,3.45,.27,.51)
      f.at(pose(s*1.45,4,-2.42,s*.51),()=>f.block(0x3f725b,s*.58,0,0,1.09,2.93,.15))
    }
    f.block(oak,0,5.9,-2.4,2.89,.11,.2)
  })
  w.solid(-4.7,0,3.27,.4,5.6,.4)
  w.actor('sign',p=>{
    p.of('iron',()=>{for(const s of sides)p.rod(iron,[s*.51,0,0],[s*.51,-.71,0],.039)})
    p.of('oak',()=>p.block(0x643320,0,-1.98,0,1.87,1.46,.17))
    p.of('bronze',()=>{
      for(const s of sides) {
        p.hoop(brass,.31*s,-1.31,.104*s,.21,.064)
        p.turn(brass,0,.12*s,[[-1.61,.27],[-1.48,.23],[-.98,.26],[-.97,0]],10)
      }
    })
  },[-2.64,5.26,3.27])
  f.at(pose(0,.14,-.73),()=>table(f,3.05,1.45))
  w.solid(0,0,-.73,3.05,1.07,1.45)
  pot(f,-.96,1.07,-.92,.61,0xbf6846)
  for(const s of sides) {
    f.at(pose(s*1.94,.14,-.65,-s*1.53),()=>chair(f))
    w.solid(s*1.94,.12,-.65,.63,.8,.65)
    f.of('terracotta',()=>f.turn(0xd8be91,.81*s,-.42,[[1.07,.096],[1.35,.15],[1.35,.1],[1.19,.09]],12))
  }
  w.actor('light',g=>{
    g.box(0xffb650,0,4,-2.52,2.94,3,.1)
    lamp(f,g,0,1.48,-.76,1.14)
    for(let j=0;j<9;j++)g.turn(0xff8122,3.39+w.rand()*.88,-3.62,[[.15,.21],[.47,.18],[.5+w.rand()*.7,.01]],7)
  })
  grove(w,[['elm',-6,-3,.9],['rose',6.2,1,1.4],['hawthorn',-6,0,1.2]])
  w.distant.box(oak,-4.65,-.5,3,.5,6,.42)
  w.distant.box(oak,-3,3.55,3,2.17,1.72,.35)
  w.distant.box(0xffba61,0,4,-2.5,3.29,3.19,.22)
  w.distant.box(0xb4704c,3.8,-1,-4,1.43,9.7,.98)
})
