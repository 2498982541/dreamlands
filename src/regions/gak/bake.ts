import type { Bake } from '../../core/site.ts'
import { at, Form, frame, inputs as common, outcrops, pose, solid, Works, type P } from '../_kit-rim/model.ts'
import { arch, bay } from '../_kit-rim/house.ts'
import { pi, sides } from '../_kit-rim/plan.ts'
import { listeners } from './listeners.ts'
import { bowl } from './site.ts'

export const inputs=[...common,'build/models/people.glb']
export const bake:Bake=async ctx=>{
  const w=new Works(ctx)
  const landing=new Form()
  for(const side of sides) {
    const f=at(29,6.5,29,pi/4)
    landing.lathe(0x7a5547,3.9*side,0,[[-.54,1.17],[.41,1.04],[.73,.8],[2.77,.63],[3.14,.46]],8,f)
    solid(w.body,3.9*side,-.31,0,1.45,3.21,1.45,f)
  }
  w.ctx.mesh({name:'landing-lava',position:[29,6.5,29],geometry:landing.geometry().translate(-29,-6.5,-29),ink:0,tone:1})
  const glass=w.part('well-glass'),blue=new Form()
  // The lip runs down to a single shallow step between the pipes.
  const lip=(a:number)=>.12+.88*Math.min(1,Math.max(0,(.78-Math.cos(a))*4))
  glass.hollow(0x157baf,0,0,[[-.36,3.8],[.25,3.68],[.34,3.29],[1.13,3.19],[1.2,3.42],[1.46,3.39],
    [1.54,3.26],[1.54,2.85],[1.41,2.77],[.08,2.79]],48,(x,y,z)=>[x,y*lip(Math.atan2(x,z)),z])
  // The water is a lid on a shaft that only its shader knows, see spring.ts.
  const lid=new Form()
  lid.face(0xffffff,Array.from({length:40},(_,i):P=>[2.8*Math.sin(i*pi/20),.18,2.8*Math.cos(i*pi/20)]))
  w.effect('spring',lid)
  const pool=Array.from({length:24},(_,i):P=>[2.94*Math.sin(i*pi/12),.18,2.94*Math.cos(i*pi/12)])
  w.body.fan(pool)
  w.body.quad([-1.9,0,3.94],[1.9,0,3.94],[1.9,.185,3.29],[-1.9,.185,3.29])
  w.body.quad([-1.9,.185,3.29],[1.9,.185,3.29],[1.9,.18,2],[-1.9,.18,2])
  for(let i=0;i<24;i++) {
    const a=i*pi/12,x=3.23*Math.sin(a),z=3.23*Math.cos(a)
    if(i>2 && i<22) solid(w.body,0,-.3,0,.96,.3+1.54*lip(a),.64,at(x,0,z,a))
    if(i%6===0 || i<4 || i>20) continue
    const h=3.8+5.1*Math.sin((i-4)*pi/16)+2.7*Math.sin(i*1.8)
    const f=at(x,0,z,a)
    glass.hollow(i%2?0x137ca4:0x26507d,0,0,[[1.48,.42],[1.9,.31],[h-.5,.21],[h-.13,.35],
      [h,.36],[h+.06,.3],[h+.04,.23],[h-.35,.16],[1.48,.22]],10,f)
    blue.lathe(0x2599bc,0,0,[[h-.47,.25],[h-.29,.26]],10,f)
    w.sky.lathe(0x187ca3,x,z,[[0,.42],[h,.31]],5)
  }
  w.effect('resonance-glass',blue)
  w.sky.lathe(0x235784,0,0,[[-.5,3.68],[1.7,3.44]],10)
  for(let i=0;i<4;i++) {
    const yaw=i*pi/2,f=at(0,0,0,yaw)
    for(let j=0;j<36;j++) {
      const z=13+(j+.5)*.55,y=j*.18
      w.put('stair-lava',pose(...f(0,y,z),yaw),p=>p.block(0x796562,0,-.28,0,5.6,.46,.55))
    }
    // The continuous incline keeps the rounded heel off the riser at the foot.
    w.body.quad(f(-2.8,0,12.72),f(-2.8,6.5,32.78),f(2.8,6.5,32.78),f(2.8,0,12.72))
    for(const s of sides) for(let k=0;k<4;k++) {
      const y=k*2.16,z=13+k*6.6
      w.put('cheek-lava',pose(...f(s*3.04,y,z),yaw),p=>p.lathe(0x553e41,0,0,
        [[-.7,.65],[.62,.58],[.88,.45],[1.42,.32],[1.51,.21]],7))
    }
  }

  const wall=w.part('wall-lava'),roof=w.part('dome-lava')
  for(const [i,a] of [.42,1.04,1.31,1.94,2.3,2.83,3.48,3.86,4.27,5.1,5.44,5.79].entries()) {
    const r=35+i%3*1.3,f=at(Math.sin(a)*r,6.5,Math.cos(a)*r,a+pi)
    const h=3.6+(i*7%8)*.63,b=3.8+(i%3)*.55,d=7+i%4,c=[0x934a3d,0x67423d,0x7f5851][i%3]
    bay(w,f,wall,c,2*b,h,'door',1.1)
    for(const s of sides) {
      bay(w,frame(f,s*b,0,-d/2,s*pi/2),wall,c,d,h,'light',.84)
      wall.block(0x513633,s*(b-.38),-.42,-d/2,1.05,1.01,d+.3,f)
      wall.block(0x513532,s*(b*.5+.55),-.41,.06,b-.96,.8,.6,f)
      wall.lathe(0x694440,s*(b-.34),-.4,[[-.34,.87],[1,.72],[h-.12,.52],[h+.6,.39]],7,f)
    }
    wall.block(c,0,-.6,-d+.36,b*2,h+.58,.77,f)
    wall.block(0x492f37,0,h-.18,-d/2,b*2+.4,.51,d+.5,f)
    solid(w.body,0,-.6,-d/2,b*2,h+1,d,f)
    w.sky.box(c,0,-1,-d/2,2*b,h+1,d,f)
    if(i===2 || i===5 || i===7 || i===11) {
      const high=h+3.4+i%3
      arch(wall,frame(f,0,0,.37),0xa67658,1.43,2.51,.59,.65)
      for(const s of sides) {
        wall.block(0x623d3d,1.73*s,-.44,.31,.63,2.97,1.33,f)
        roof.block(0x583338,0,h+.27,-d/2+s*(d/2-.3),2*b+.25,.92,.84,f)
        const x=s*b*.43,t=high+s*1.49
        roof.hollow(0x784039,x,-d/2,[[h+.29,1.96],[h+1.29,1.73],[t-.39,.86],[t,1.25],
          [t+.4,1.13],[t+.4,.71],[h+.29,.72]],8,f)
        w.sky.lathe(0x724049,x,-d/2,[[h,1.86],[t,1.11]],5,f)
      }
    } else if(i===1 || i===6 || i===9) {
      const top=h+6.9+i%3
      for(let j=0;j<3;j++) {
        const t=h+.32+1.38*j
        roof.block(0x754444,0,t,-d/2,b*2-j*1.88,1.39,d-j*1.68,f,.21)
        roof.block(0x59333a,0,t+1.16,-d/2,b*2+.28-j*1.88,.32,d+.28-j*1.68,f)
      }
      roof.hollow(0x51313b,0,-d/2,[[h+4.3,1.65],[top-.87,.89],[top,1.28],[top,.72],[h+4.3,.76]],7,f)
      w.sky.lathe(0x673f3a,0,-d/2,[[h,b],[top,.91]],6,f)
    } else {
      const flue=h+b+1.09
      roof.lathe(0x644049,0,-d/2,[[h+.31,b],[h+.57,b+.13],[h+1,b-.3],[h+b*.71,b*.69],
        [h+b,.84],[h+b+.93,1.03],[flue,1.14]],12,f)
      roof.hollow(0x362738,0,-d/2,[[flue,1.14],[flue+.42,1.16],[flue+.53,.91],[flue+.53,.61],[flue,.58]],12,f)
      w.sky.lathe(0x734849,0,-d/2,[[h,b],[flue,.95]],8,f)
    }
  }
  outcrops(w,'rock-lava',0x674446,bowl,Array.from({length:22},(_,i)=>{
    const a=.27+i*2.4,r=53+9*w.rng()
    return [Math.sin(a)*r,Math.cos(a)*r,2+w.rng()*5]
  }).filter(([x,z])=>Math.abs(x)>8&&Math.abs(z)>9&&x+z<53))
  await listeners(w)
  w.finish()
}
