import { garden } from '../../flora/index.ts'
import { build,pose,Shape,inputs as common,type P } from '../_kit-middle/model.ts'
import { sides,tau } from '../_kit-middle/plan.ts'
import { houses } from '../_kit-middle/houses.ts'
import { outcrop,arcade } from '../_kit-middle/stone.ts'
import { crossing } from '../_kit-middle/spans.ts'
import { apples,bridge,groves,sag } from './site.ts'

export const inputs=[...common,'src/flora/*.ts']
const cedar=0xa36336,tile=0x844032,sand=0xd39258

function cabin(m:Shape) {
  m.block(cedar,0,-5.72,0,3.8,.51,5.08)
  for(const k of sides) {
    m.block(0xc68745,k*1.69,-5.39,0,.24,1.36,4.84)
    for(const j of sides) {
      m.rod(0x6d452f,[k*1.69,-4.67,j*2.24],[k*1.68,-1.79,j*2.19],.15)
      m.rod(0x5b4044,[k*1.78,-2.31,j*1.79],[0,0,j*.67],.111)
    }
    m.rod(0x644334,[-.37,0,k*.72],[.37,0,k*.72],.31,.31,10)
    m.block(cedar,0,-4.65,k*1.78,2.94,.28,.68)
  }
  m.turn(tile,0,0,[[-2.21,0],[-2.21,3.39],[-2.03,3.42],[-1.71,1.94],[-1.13,.79],[-1.03,0]],10)
  m.turn(0xc3a14e,1.8,0,[[-4.55,.23],[-4.33,.33],[-4.16,.16],[-3.71,.16],[-3.42,.38],[-3.38,0]],9)
}
export const bake=build(w=>{
  houses(w,'orchard',groves)
  const g=garden(w.ctx)
  for(const [x,z] of apples) g.add('orange',x,0,z,w.rand()*tau,1.24+w.rand()*.42)
  g.bake()
  const gate=w.part('fruit-gate-sandstone'),wall=w.part('wall-adobe')
  for(const k of sides) {
    const x=k*31.1
    wall.block(sand,x,-2,0,2.47,8.56,65.24,.21)
    wall.block(0xc68a66,x,6.18,0,2.78,.58,65.66,.12)
    w.solid(x,-2,0,2.47,8.56,65.24)
    w.distant.box(sand,x,-3,0,2.71,9.87,65)
    for(const z of [-32.21,32.21]) {
      const west=z<0?3:0,x=west+k*5.6,span=31.3-k*x
      const mid=x+k*span/2
      wall.block(sand,mid,-2,z,span,8,2.35,.18)
      wall.block(0xc68a66,mid,5.85,z,span+.19,.61,2.66,.11)
      w.solid(mid,-2,z,span,8,2.34)
      w.distant.box(sand,mid,-2,z,span,8.39,2.39)
      gate.turn(0xdbaa75,x,z,[[-1,2.21],[.74,2.31],[1.3,1.89],[10.42,1.77],[10.82,2.13],[11.07,2.15]],12)
      w.part('tower-tile').turn(tile,x,z,[[10.94,2.08],[11.04,2.78],[11.51,2.75],[13.57,1],[15,.17],[15,0]],12)
      w.solid(x,-1,z,4,12,4)
      w.distant.turn(tile,x,z,[[-1,2],[11,2],[15,0]],7)
    }
  }
  arcade(w,0xe9b871,'gate-limestone',32.21,8.39,6.11,3.11,2.93)
  gate.arch(0xe9b871,3,6.21,-32.21,4.39,2.74,1.41,3.11)
  crossing(w,[bridge],4.86)
  const cable=w.part('cable-hemp'),supports=w.part('gallows-cedar')
  cable.tube(0x7c5949,Array.from({length:33},(_,i):P=>[-8,sag(i/32),39+55*i/32]),()=>.145)
  for(const z of [39,94]) {
    for(const k of sides) {
      const x=-8+k*3.38
      supports.rod(cedar,[x,-5,z],[x,6.49,z],.47,.36)
      supports.rod(cedar,[x,2.14,z],[-8,5.3,z],.28)
      w.solid(x,-5,z,.89,11.5,.89)
      w.distant.rod(cedar,[x,-5,z],[x,6.49,z],.6,.42)
    }
    supports.block(cedar,-8,5.39,z,8.43,.84,1.31)
    supports.rod(0x8f5737,[-8.42,5.21,z],[-7.58,5.21,z],.76,.76,12)
  }
  for(const name of ['arrival-cedar','departure-cedar']) w.effect(name,cabin)
  const faces=[]
  for(let i=0;i<30;i++) {
    const a=tau*i/30
    const r=43/Math.sqrt(Math.hypot(Math.sin(a)**2,Math.cos(a)**2)),x=r*Math.sin(a),z=r*Math.cos(a)
    if(Math.abs(x)<9) continue
    faces.push(pose(x,-17.1,z,a,7.87,14+w.rand()*3.2,6.8))
  }
  outcrop(w,'rock-sandstone',0xbd7354,faces)
})
