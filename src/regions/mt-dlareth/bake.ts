import { build,pose,type P } from '../_kit-middle/model.ts'
import { sides,tau } from '../_kit-middle/plan.ts'
import { outcrop,debris } from '../_kit-middle/stone.ts'
import { bed } from './site.ts'
export {inputs} from '../_kit-middle/model.ts'
export const bake=build(w=>{
  const iron=0x533541,red=0xa14e3d
  const rock=w.part('forge-lava')
  for(const k of sides) {
    const x=k*8
    rock.block(red,x,-45,50,5.72,7.16,18,.43)
    for(let i=0;i<4;i++) {
      const u=k*(6.11+.6*w.rand()),z=43.9+i*4.09
      rock.turn(i%2?red:0xa0523a,u,z,[[-44.6,1.29],[-43.4,1.37],[-43.18,1.06],[-39.5,1.08],[-38,1.26],[-36.1,.81]],9)
    }
    w.solid(x,-45,50,5.62,7.12,18)
    rock.tube(iron,[[x,-42,58],[x,-37,60],[x*.46,-32,59],[0,-30,58]],t=>1.18-.56*t,10)
  }
  rock.arch(0x79372d,0,-38,50,5.38,6.32,5.6,18,26)
  for(const z of [46,52,58]) rock.arch(0x864236,0,-38,z,4.98,5.78,1.67,1.21,17)
  rock.block(0x653030,0,-46,40,13,17,4,.72)
  w.solid(0,-46,40,14,17,4)
  w.solid(0,-31.83,50,11.74,5.43,18)
  const kiln=w.part('hearth-basalt')
  kiln.turn(0x78403b,0,44,[[-31.67,5.7],[-22,4.49],[-18,3.69],[-17.76,3.88],[-16.24,3.92],
    [-15.77,3.51],[5,2.92],[7,3.26],[8,3.12],[8.11,2.42],[5.7,2.19]],18)
  kiln.block(0x49292d,0,-44.29,44,4.86,1.11,4.26)
  w.solid(0,-44.29,44,4.86,1.11,4.26)
  for(const k of sides) {
    kiln.block(iron,k*2,-43.24,44,1.22,3.14,3.81,.2)
    w.solid(k*2,-43.24,44,1.22,3.14,3.81)
  }
  kiln.arch(iron,0,-40.21,44,1.46,1.64,1.16,3.76)
  const tools=w.part('anvil-iron')
  tools.turn(iron,2,51,[[-44,.72],[-43.74,.65],[-43.45,.32],[-43.18,.54]],7)
  tools.block(0x362d39,2,-43.18,51,1.42,.36,.72)
  tools.rod(iron,[1.31,-42.98,51],[.53,-42.91,51],.21,.043,8)
  tools.block(iron,2.47,-42.83,51,.34,.26,.53)
  w.part('hammer-oak').rod(0xb77442,[2.47,-42.67,51],[1.52,-42.81,51.26],.068,.081,8)
  w.solid(2,-44,51,1.4,1.22,.84)
  w.effect('coals',m=>{
    // A bed of clinker with a few live coals, under real flames.
    for(let i=0;i<120;i++) {
      const x=w.rand()*2.32-1.16,z=w.rand()*2.46+43
      m.oval(i%5?0x2c0d07:0xc2400e,x,-43.06+.2*w.rand(),z,.17,.12,.15,6)
    }
    m.turn(0xf57a25,0,44,[[7.07,2.31],[7.07,0]],22)
  })
  w.effect('sparks',m=>{
    for(let i=0;i<116;i++) {
      const a=i*2.4
      m.oval(0xff9c2a,1.31*Math.cos(a),i,1.31*Math.sin(a),.23,.32,.23,6)
    }
  },[0,8,44])
  const ledges=[],tail:P[]=[]
  for(let i=0;i<64;i++) {
    const k=sides[i%2],x=k*(12+w.rand()*19),z=29+w.rand()*26
    const r=4.54+9.61*w.rand()
    ledges.push(pose(x,-43.1,z,0,Math.min((Math.abs(x)-6.27)*.78,r),11+21*w.rand(),r))
  }
  for(let i=0;i<44;i++) {
    const a=tau*i/44,r=41+w.rand()*52,x=r*Math.sin(a),z=r*Math.cos(a)
    if(z>65||z>20&&Math.abs(x)<32) continue
    ledges.push(pose(x,bed(x,z,0)-4,z,a,9,17+24*w.rand(),16))
  }
  for(let i=0;i<64;i++) {
    const x=sides[i%2]*(4+6*w.rand()),z=47+14*w.rand()
    tail.push([x,-44,z])
  }
  outcrop(w,'rock-lava',0xaf5940,ledges)
  debris(w,0x733c32,tail,1.47)
  w.distant.turn(red,0,44,[[-45,8],[-26,6],[7,3.12],[8.14,3.45]],10)
  for(const k of sides) for(let i=0;i<8;i++)
    w.distant.turn(red,k*(13+i*5),49-i*2,[[-96,12],[-21,7],[-8-w.rand()*22,2],[-8,0]],8)
})
