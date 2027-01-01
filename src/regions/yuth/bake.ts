import { build,pose } from '../_kit-middle/model.ts'
import { sides,tau } from '../_kit-middle/plan.ts'
import { outcrop } from '../_kit-middle/stone.ts'
import { crossing } from '../_kit-middle/spans.ts'
import { spans } from './site.ts'
export {inputs} from '../_kit-middle/model.ts'

const black=0x554344,gold=0xc69a55,lime=0xdac49b,ink=0x9b6c4e
export const bake=build(w=>{
  const pages=w.part('court-parchment'),binding=w.part('binding-brass')
  const hall=w.part('cloister-lime'),cap=w.part('roof-bronze')
  // The spine ends on the axis of the footbridge, between the two banks of copyists.
  for(const k of sides) {
    for(let i=-2;i<=2;i++) {
      const z=i*3.46
      pages.block(i===1?0xffefc7:0xf3d995,k*3.11,-.26,z,5.97,.39,3.39,.071)
      for(const j of sides) {
        binding.block(gold,k*5.88,.122,z+j*1.32,.22,.046,.23)
        binding.ink(1,()=>binding.block(ink,k*5.61,.121,z+j*1.48,.54,.048,.095))
      }
      if(!(k>0&&i===1)) {
        for(let j=0;j<4;j++) for(let l=0;l<5;l++) {
          const x=k*(.7+l*.92)
          const length=.43+.38*w.rand()
          binding.ink(1,()=>binding.box(ink,x,.124,z+.52*(j-1.5),length,.033,.11))
        }
      }
    }
    binding.ink(2,()=>binding.rod(black,[k*.11,.041,-8.85],[k*.11,.041,8.85],.101))
    const x=12.59*k
    for(const z of [-11,-5,1,7,11]) {
      const a=x-3.11*k
      hall.turn(lime,a,z,[[-.44,.76],[.48,.76],[.63,.51],[5.48,.44],[5.77,.69],[6.19,.72]],10)
      w.solid(a,-.4,z,1.15,6.91,1.13)
    }
    for(const j of [-1,1]) {
      hall.block(lime,x+2.8*k,-1,6.03*j,1.19,7.04,10.86)
      w.solid(x+2.8*k,-1,6.03*j,1.19,7.04,10.86)
    }
    hall.block(lime,x+2.8*k,-1,0,1.21,2.5,1.34)
    hall.block(lime,x+2.8*k,4.17,0,1.19,1.9,1.34)
    cap.block(black,x,5.91,0,9.12,.58,24.12)
    hall.block(lime,x,6.36,0,7.81,1.31,23.24)
    cap.block(black,x,7.62,0,8.37,.46,23.89)
    w.solid(x,5.9,0,9.01,2.18,24)
    w.distant.box(lime,x,-1,0,8.15,9,23.44)
    const seats=w.part('desks-cedar')
    for(const z of [-5,1,7]) {
      seats.block(0x995c38,k*7.31,.86,z,1.07,.18,2.11)
      pages.block(0xfae0ba,k*7.31,1.034,z,.84,.074,1.27)
      for(const j of sides) seats.block(black,k*7.31,-.18,z+.76*j,.69,1.07,.27)
      w.solid(7.31*k,-.09,z,1.08,1.13,2.16)
    }
    const t=12.49*k
    hall.turn(lime,x,t,[[-1,3.07],[6.21,2.89],[8.53,2.64],[8.81,2.84],[14-k*3,2.36],[14.28-k*3,2.68]],16)
    w.solid(x,-1,t,5.21,16-k*3,5.12)
    for(let i=0;i<8;i++) {
      const a=i*tau/8
      hall.rod(lime,[x+2.44*Math.sin(a),14.17-k*3,t+2.44*Math.cos(a)],
        [x+2.27*Math.sin(a),17.36-k*3,t+2.27*Math.cos(a)],.24)
    }
    cap.turn(0x547374,x,t,[[17.31-k*3,0],[17.31-k*3,3.07],[17.69-k*3,3.07],[19.52-k*3,1.73],[22.14-k*3,.33],[23.32-k*3,0]],14)
    w.distant.turn(lime,x,t,[[-2,3],[17.32-k*3,2.76],[23.32-k*3,0]],8)
    for(const u of sides) {
      const x=u*5,z=13.08*k
      hall.block(lime,x,-.56,z,5.34,6.83,2.25)
      w.solid(x,-1,z,5.35,7.44,2.31)
      cap.block(black,x,6.23,z,5.6,.52,2.73)
    }
    hall.arch(lime,0,4.31,13.08*k,2.44,1.84,1.11,2.31)
    w.solid(0,6.08,13.08*k,4.86,1.37,2.34)
  }
  w.solid(0,-.32,0,12.08,.44,17.28)
  w.effect('ink-foot',f=>{
    f.oval(0x805638,0,0,.1,.087,.018,.088,12)
    f.oval(0x805638,0,0,-.067,.109,.019,.143,12)
  })
  crossing(w,spans,4.37)
  const needle=[]
  for(let i=0;i<64;i++) {
    const a=i*tau/64,r=23+w.rand()*5.32,x=r*Math.sin(a),z=r*Math.cos(a)
    if(Math.abs(x)<7) continue
    needle.push(pose(x,-37,z,a,4.41+w.rand()*3.17,18+15*w.rand(),5.71))
    if(i%3===0) needle.push(pose(x*1.34,-49,z*1.42,a,6,22,5.63))
  }
  for(let i=0;i<57;i++) {
    const a=tau*i/57,r=67+13*Math.cos(5*a),x=r*Math.sin(a),z=r*Math.cos(a)
    if(Math.abs(x)<17||x>0&&Math.abs(z)<19) continue
    const ground=w.ctx.site.terrain!.sample(x,z,0).height
    needle.push(pose(x,ground-4,z,a,9,10+w.rand()*21,6+w.rand()*8))
  }
  outcrop(w,'rock-schist',0x817480,needle)
})
