import { build, ramp, pose, Shape, type P } from '../_kit-middle/model.ts'
import { sides,tau } from '../_kit-middle/plan.ts'
import { debris, outcrop } from '../_kit-middle/stone.ts'
import { snow,way } from './site.ts'

import { inputs as kit } from '../_kit-middle/model.ts'
import { inputs as yard,landOf,strewn } from '../_kit-west/yard.ts'
export const inputs=[...kit,...yard]
const cool=0x8b8885,pale=0xdcd4bd
export const bake=build(w=>{
  const f=w.part('rain-house-granite'),floor=w.part('floor-flag')
  floor.block(0x786d61,0,-21.78,44,12,.96,13)
  w.solid(0,-21.6,44,12,.78,13)
  for(const k of sides) ramp(w,'floor-flag',0x786d61,[0,-20.82,44+k*6.47],[0,-21.04,44+k*7.38],12)
  for(const k of sides) {
    for(const z of [39,44,49]) {
      const x=k*4.45
      f.turn(cool,x,z,[[-21,.94],[-20.4,.94],[-20.22,.79],[-20.03,.66],[-14.1,.48],[-13.91,.75],[-13.7,.76]],10)
      f.block(pale,x,-13.74,z,1.84,.55,1.84)
      w.solid(x,-21,z,1.38,7.9,1.38)
      w.distant.rod(cool,[x,-22,z],[x,-12.5,z],.84,.58,6)
    }
    f.block(cool,k*4.45,-13.24,44,1.65,.91,12.35)
    f.block(pale,k*4.45,-12.33,44,1.89,.24,12.59)
    f.arch(pale,0,-13.21,44+5*k,3.85,3.01,.72,1.31)
    w.distant.box(pale,k*4.45,-13.3,44,1.93,1.3,12.42)
    w.distant.box(pale,0,-12.5,44+k*5,8.3,1.39,1.3)
  }
  const bowls=[],bed=new Shape('bronze')
  bed.turn(0xae8046,0,0,[[0,.45],[.13,.48],[.18,.32],[.26,.29],[.47,.7],[.77,.88],[.83,.88],[.84,.8],[.69,.76],[.4,.31],[.38,0]],24)
  for(const k of sides) for(const z of [41,44,47]) {
    bowls.push(pose(k*2.56,-20.82,z))
    w.part('bowls-water').turn(0x84b9bb,k*2.56,z,[[-20.16,.72],[-20.16,0]],24)
    w.solid(k*2.56,-20.92,z,1.36,.89,1.36)
  }
  w.repeat('bowls-bronze',bed,bowls)
  w.effect('tears',m=>{
    for(let i=0;i<173;i++) {
      const x=(w.rand()-.5)*6.46,z=(w.rand()-.5)*8.66
      const y=i%13
      m.rod(0xffeba4,[x,y+.09,z],[x,y+.34+w.rand()*.32,z],.027,.036,4)
    }
  },[0,-20.8,44])
  const rock=[],ice=[],scree:P[]=[]
  for(let i=0;i<38;i++) {
    const a=.98+4.31*w.rand(),r=12+72*w.rand(),x=r*Math.sin(a),z=r*Math.cos(a)
    const y=snow(x,z,0),s=5+w.rand()*14
    if(r<1.45*s+6||z>22&&way(x,z).d<Math.min(18,s*1.5+5)) continue
    rock.push(pose(x,y-s*.3,z,a,s*.71,s*1.33,s))
    if(r<44) ice.push(pose(x,y+s*.68,z,a,s*.73,s*.4,s*.79))
  }
  for(let i=0;i<64;i++) {
    const a=w.rand()*tau,r=7.6+w.rand()*2.83
    const x=r*Math.sin(a),z=44+r*Math.cos(a)
    if(Math.abs(x)>4.3) scree.push([x,snow(x,z,0),z])
  }
  outcrop(w,'rock-granite',0x8b8493,rock)
  outcrop(w,'snow',0xe6eaf0,ice)
  debris(w,cool,scree)
  const level=landOf(w.ctx)
  strewn(w.ctx,level,w.rand,62,()=>{ const a=tau*w.rand(),r=14+88*w.rand()**.8; return [r*Math.sin(a),r*Math.cos(a)] },(x,z)=>(z<41?Math.abs(x)>4:way(x,z).d>3.2) && Math.hypot(x,z-44)>9,.7)
})
