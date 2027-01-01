import { build,pose,ramp } from '../_kit-middle/model.ts'
import { half,sides } from '../_kit-middle/plan.ts'
import { houses } from '../_kit-middle/houses.ts'
import { tufts } from '../_kit-middle/stone.ts'
import { banks,narrow,stream } from './site.ts'
import { random } from '../../core/random.ts'
import { drop,pebbles,pick,scatter,seat,stones as stoneShapes,type Bed } from '../_kit-rock/rocks.ts'
export {inputs} from '../_kit-middle/model.ts'

export const bake=build(w=>{
  houses(w,'reed',banks)
  const pipes=w.part('pipes-reed')
  const beds=[]
  for(let i=0;i<210;i++) {
    const z=w.rand()*132-66,k=sides[i%2]
    if(Math.abs(z)<4||Math.abs(z+26)<4||Math.abs(z-24)<4) continue
    const x=stream(z)+(5.98+w.rand()*2.21)*k
    beds.push(pose(x,w.ctx.site.terrain!.sample(x,z,0).height,z,i,.78+w.rand()*.53))
  }
  // Where the water gives out: reeds standing in it, and stones it keeps wet.
  const stones:Bed={}, rng=random('where the ford water gives out')
  for(let i=0;i<300;i++) {
    const k=sides[i%2], z=sides[(i>>1)%2]*(50+28*rng()), half=7.75/narrow(z)
    const x=stream(z)+k*(half*(.55+.7*rng())+2.2*rng()**2)
    const y=w.ctx.site.terrain!.sample(x,z,0).height
    beds.push(pose(x,y,z,i,.6+rng()*.5))
    if(i%3) continue
    const name=pick(i%9?pebbles:stoneShapes,rng)
    drop(stones,name,seat(name,x+rng()-.5,y,z+rng()-.5,.14+.4*rng()**3,rng,[0,1,0]))
  }
  scatter(w.ctx,stones,{prefix:'ford-',cellSize:80,tint:.6})
  tufts(w,'reeds',beds)
  const creek=w.part('stream-water')
  creek.patch((u,v)=>Math.sin(81*u+13*v)>.64?0x73a3a1:0x487c78,107,7,(u,v)=>{
    const z=162*u-81
    return [stream(z)+(v-.5)*15.5/narrow(z),-.17+.037*Math.cos(5*v+56*u),z]
  })
  const bridge=w.part('bridge-cedar')
  for(const z of [0,-26,24]) {
    const x=stream(z)
    bridge.block(0x966a44,x,-.34,z,20,.5,5.32)
    w.solid(x,-.34,z,20,.5,5.32)
    for(const k of sides) ramp(w,'bridge-cedar',0x966a44,[x+k*9.96,.16,z],[x+k*10.86,-.045,z],5.32)
    for(const k of sides) {
      for(const i of [-8,-3,3,8]) bridge.rod(0x794831,[x+i,-1.41,z+2.49*k],[x+i,1.2,z+2.49*k],.17)
      bridge.rod(0x875235,[x-8,1.05,z+2.49*k],[x+8,1.05,z+2.49*k],.13)
    }
  }
  for(const [x,z,a,,width,depth] of banks) {
    for(const side of sides) {
      const frame=pose(x,0,z,a)
      pipes.at(frame,()=>{
        for(let j=0;j<7;j++) {
          const u=side*(width*2.26+j*.32),v=depth*4.42,h=5.6+2.1*Math.cos(.48*j+z)
          pipes.turn(j%2?0xe0b963:0xbd8d42,u,v,[[-.09,.145],[h-.24,.141],[h-.18,.17],[h,.17],[h,.096],[h-.45,.096]],9)
        }
        for(const y of [1.5,3.42]) pipes.rod(0x6e472d,[side*width*2.11,y,4.31*depth],[side*(width*2.26+2),y,4.31*depth],.11)
      })
    }
  }
  for(const k of sides) {
    const x=stream(0)+k*8.36
    for(const j of sides) {
      const z=j*2.44
      pipes.turn(0xb68238,x,z,[[-1,.31],[6.83,.23],[7.31,.31],[7.45,.23],[7.45,.18],[6.93,.18]],11)
      w.solid(x,-.48,z,.47,7.6,.47)
      w.distant.rod(0xd6a553,[x,-1,z],[x,7.65,z],.46,.29,6)
    }
    pipes.rod(0xd6a553,[x,6.71,-2.77],[x,6.71,2.77],.29)
    for(let i=-5;i<=5;i++) {
      const z=.42*i,h=2.95+2.01*Math.cos(i*.29)**2
      pipes.turn(0xe8c980,x,z,[[h,.14],[h+.12,.18],[h+.18,.13],[6.71,.131]],8)
    }
  }
  for(const k of sides) pipes.at(pose(stream(0)+k*8.36,5.48,0,half),()=>{
    pipes.arch(0xffe7ad,0,0,0,2.69,1.88,.31,.55,14)
  })
})
