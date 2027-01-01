import { mill, sails } from '../_kit-ulthar/mill.ts'
import { Shell, stuff } from '../_kit-ulthar/shell.ts'
import { part } from '../_kit-ulthar/parts.ts'
import { goods } from '../_kit-middle/houses.ts'
import { build, half, pose, sides } from '../_kit-wayside/model.ts'
import { lamp, oak, stone } from '../_kit-wayside/joinery.ts'
import { grove } from '../_kit-wayside/growth.ts'
export { inputs } from '../_kit-wayside/model.ts'

export const bake=build(w=>{
  const f=w.part('mill-door'),s=new Shell('over the Skai')
  mill(s)
  const millBody=s.geometry(),a=millBody.attributes
  for(let i=0;i<a.position.count;i++) {
    const k=Math.floor(a.uv.getX(i))
    a.inkTone.setX(i,k===stuff.timber?3:k===stuff.shingle?15:k===stuff.rubble?9:1)
  }
  const at=pose(0,0,-1.4)
  w.ctx.mesh({name:'mill',geometry:millBody,position:[0,0,0],ink:0,tone:1},{repeated:true})
  w.ctx.place('mill',[at])
  for(const [size,offset] of [[1,1.86],[.57,3.51]]){
    const rotor=new Shell('vanes')
    sails(rotor)
    const g=rotor.geometry().scale(size,size,size)
    const {uv,inkTone}=g.attributes
    for(let i=0;i<uv.count;i++)inkTone.setX(i,Math.floor(uv.getX(i))===stuff.timber?3:13)
    w.ctx.mesh({name:size===1?'sails':'counter',geometry:g,position:[0,11.6,offset],ink:0,tone:1},{repeated:true,authored:true})
    w.ctx.place(size===1?'sails':'counter',[pose(0,11.6,offset)])
  }
  f.of('oak',()=>{
    f.rod(oak,[0,11.6,1.6],[0,11.6,3.93],.2,.23,10)
    f.block(0x743f31,0,-.53,2.61,2.03,3,.29)
    for(const t of sides) f.block(0x4b3527,t*1.02,-.23,2.63,.23,2.85,.36)
    f.block(oak,0,2.46,2.74,2.67,.25,.6)
    for(const y of [.57,1.94])f.box(0x452c26,0,y,2.78,1.96,.11,.08)
    for(let i=0;i<4;i++) f.at(pose(0,0,-1.4,i*half),()=>{
      f.block(0x432e2d,0,5.21,3.29,1.17,1.39,.21)
      f.block(stone,0,5.08,3.38,1.41,.19,.53)
      f.box(oak,0,5.19,3.43,.108,1.52,.11)
      f.box(oak,0,6.04,3.43,1.25,.09,.12)
    })
  })
  w.actor('light',g=>{
    lamp(f,g,-1.56,2.01,2.84)
    for(let i=0;i<4;i++)g.at(pose(0,0,-1.4,i*half),()=>g.box(0xffb449,0,5.31,3.406,1,1.18,.024))
  })
  for(let i=0;i<4;i++)w.solid(0,-.4,-1.4,7.75,10,3.22,i*half/2)
  goods(w,'barrel',[pose(-2.77,0,2.88),pose(-3.23,0,2.14)])
  w.ctx.mesh({name:'sack-wheat',position:[0,0,0],geometry:part('sacks'),ink:0,tone:1},{repeated:true})
  w.ctx.place('sack-wheat',[pose(2.37,0,2.4),pose(3.58,0,2.14,1),pose(2.98,.44,2.39)])
  w.solid(2.9,0,2.37,2.3,.93,.98)
  grove(w,[['hawthorn',-5,-2,1.3],['hawthorn',-5,0,1.15],['apple',6,-3,.88],['poppy',4.7,2,1.7]])
  w.distant.turn(0x8a6c52,0,-1.4,[[-1,4.2],[10,2.65],[11,2.97],[13.52,0]],8)
  for(let i=0;i<4;i++)w.distant.at(pose(0,11.6,2).makeRotationZ(.7+i*half).setPosition(0,11.6,2),()=>w.distant.box(stone,.45,0,0,1.14,7,.2))
})
