import { build,pose,Shape,type P } from '../_kit-middle/model.ts'
import { sides,pi,tau } from '../_kit-middle/plan.ts'
import { forest } from '../_kit-middle/trees.ts'
import { tufts } from '../_kit-middle/stone.ts'
import { bend,trails } from './site.ts'
export {inputs} from '../_kit-middle/model.ts'

export const bake=build(w=>{
  const ebony=0x786684,gate=w.part('gate-ebony'),trees:P[]=[],violet=w.part('ground-violet')
  violet.patch(0xc38fde,80,18,(u,v)=>{
    const a=u*tau,r=(70+6*Math.sin(8*a)+4*Math.sin(13*a))*v
    return [r*Math.sin(a),.087-.056*v,-r*Math.cos(a)]
  })
  for(const k of sides) {
    const path:P[]=[[5*k,-2,0],[6.2*k,2.9,1],[5*k,8,2],[1*k,13,1],[-6*k,18,-2],[-7*k,22,1],[-4*k,31,-4]]
    gate.tube(ebony,path,t=>2.42-2.19*t,13)
    gate.tube(ebony,[[k*4,9,2],[7*k,14,-1],[8*k,19,1],[k*12,28,5]],t=>1.6-1.51*t,9)
    for(let i=0;i<12;i++) {
      const t=tau*i/12
      gate.tube(0x948196,[[5*k,6,1],[5*k+1.42*Math.sin(t),2,1+1.72*Math.cos(t)],
        [5*k+3*Math.sin(t),.33,2+3.1*Math.cos(t)],[7*k+3.26*Math.sin(t),-.29,2+6*Math.cos(t)]],u=>.61-.56*u)
    }
    w.solid(5.6*k,-.4,1,3.52,9,3.43)
    w.distant.tube(ebony,path,t=>2.59-2.21*t,6)
  }
  for(let i=0;i<130;i++) {
    const a=2.399*i,r=11+65*w.rand()
    const x=r*Math.cos(a),z=r*Math.sin(a)
    if(Math.abs(x-bend(z))<5||Math.abs(z-2.2)<6||trees.some(([u,,v])=>Math.hypot(u-x,v-z)<7)) continue
    trees.push([x,0,z])
  }
  forest(w,trees,true)
  const pale=new Shape('guide')
  pale.turn(0xfffaf1,0,0,[[-.21,.36],[.12,.39],[.17,.32],[.2,.17],[.21,0]],12)
  w.repeat('guide-marble',pale,trails.flat().map(([x,z])=>pose(x,0,z,0,1.27,1,.87)))
  w.effect('water',m=>m.patch(0xffffff,24,1,(u,v)=>[1.5*v*Math.sin(tau*u),.105,-1.5*v*Math.cos(tau*u)]))
  tufts(w,'iris',trees.flatMap(([x,y,z])=>Array.from({length:4},()=>pose(x+4*w.rand()-2,y,z+4*w.rand()-2,pi*w.rand(),2.11))))
})
