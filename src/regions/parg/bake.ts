import { build, pose, Shape, type P } from '../_kit-middle/model.ts'
import { half,sides,tau } from '../_kit-middle/plan.ts'
import { forest } from '../_kit-middle/trees.ts'
import { houses } from '../_kit-middle/houses.ts'
import { lots } from './site.ts'
export {inputs} from '../_kit-middle/model.ts'

export const bake=build(w=>{
  houses(w,'carver',lots)
  const plank=new Shape('palisade'),oak=0xcb9366
  plank.block(oak,0,-.72,0,.85,7.06,.55)
  plank.face(oak,[-.42,6.32,.24],[.42,6.32,.24],[.1,7.36,0])
  plank.face(oak,[.42,6.32,-.24],[-.42,6.32,-.24],[.1,7.36,0])
  for(const k of sides) plank.face(oak,[k*.42,6.32,.24*k],[k*.42,6.32,-.24*k],[.1,7.36,0])
  const wall=[],beams=w.part('rails-timber')
  for(let i=0;i<4;i++) {
    const a=i*half
    for(const k of sides) {
      const gap=i===2?0:4
      const width=26-gap,x=(gap+width/2)*k
      const frame=pose(0,0,0,a)
      beams.at(frame,()=>{
        for(const y of [1.1,4.81]) beams.box(0x8c6447,x,y,25.69,width,.32,.26)
      })
      w.solid(x*Math.cos(a)+26*Math.sin(a),-.48,26*Math.cos(a)-x*Math.sin(a),width,7,.6,a)
      w.distant.at(frame,()=>w.distant.box(oak,x,-1,26,width,7.7,.7))
      const n=Math.ceil(width/.86)
      for(let j=0;j<n;j++) wall.push(frame.clone().multiply(pose(k*(gap+(j+.5)*width/n),0,26,w.rand()*.09,.996,.95+.11*w.rand(),1)))
    }
  }
  w.repeat('palisade-timber',plank,wall)
  const gate=w.part('river-gate-oak'),iron=w.part('nails-iron'),rags=w.part('cloth-carmine')
  for(const k of sides) {
    gate.block(0x986846,2*k,-.29,26,3.98,6.82,.77)
    gate.block(0xb68754,4.36*k,-.37,26,.95,9,1.17)
    for(const z of [25.43,26.57]) {
      gate.rod(0xbd9668,[k*3.82,.65,z],[k*.28,5.86,z],.24,.24,7)
      for(const y of [1.37,4.81]) iron.block(0x786676,2*k,y,z,4.22,.38,.2)
      for(let j=0;j<7;j++) {
        const x=k*(j+.4)*.57
        for(const y of [1.54,5]) iron.oval(0xa4a0a2,x,y,z,.14,.14,.19,7)
      }
      for(const j of [0,1,2]) {
        const x=k*(.52+j*1.45),len=2.93+w.rand()*2.38
        rags.patch(0xff523d,4,9,(u,v)=>[x-Math.sign(z-26)*.91*(u-.5)+k*.51*v*v,7.11-len*v+.29*Math.sin(7*u)*v*v,
          z+Math.sign(z-26)*(.32+.16*Math.cos(8*v+7*u)+.42*v*v)])
      }
    }
    for(const x of [k*7.3,k*20]) {
      gate.turn(0x8a6842,x,24,[[-.5,.51],[.4,.46],[7,.33],[7.05,.42],[7.2,.42],[7.25,.34]],14)
      iron.turn(0x6c6264,x,24,[[7.2,.36],[7.46,.92],[7.80,1.20],[7.98,1.24],[8.0,1.14],[7.84,1.06],[7.72,.6],[7.70,0]],18)
      w.solid(x,-.4,24,.77,8,.77)
    }
  }
  gate.block(0xc89465,0,6.41,26,10.78,.71,1.65)
  w.solid(0,-.5,26,8.32,7.58,1.12)
  // The old beacon flames drew these. Without them every tree would stand elsewhere, some in the walks.
  for(let i=0;i<36;i++) w.rand()
  const ivory=w.part('tusks-ivory')
  for(const k of sides) for(const j of sides) {
    const x=k*25.87
    ivory.tube(0xffe9b8,[[x,0,3.89*j],[x,3.7,3.78*j],[x,6.56,2.5*j],[x,7.7,.3*j]],t=>.62-.58*t,9)
    w.solid(x,-.3,j*3.89,1,4.5,1)
  }
  const trees:P[]=[]
  for(let i=0;i<41;i++) {
    const a=tau*i/41,r=36+w.rand()*20
    const x=r*Math.sin(a),z=r*Math.cos(a)
    if(Math.abs(x)<6||Math.abs(z)<6) continue
    trees.push([x,0,z])
  }
  // A bald summit beyond the wood stands pale in the gate's sky. Crowns close that side.
  trees.push([34.5,0,19],[35,0,13],[34,0,8],[41,0,20],[39,0,8],[45,0,13],[34.5,0,3.5],[41,0,2])
  forest(w,trees)
})
