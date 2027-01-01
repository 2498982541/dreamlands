import { at, build, Form, frame, matrix, solid, type Frame, type Works } from '../_kit-rim/model.ts'
import { bay, hip } from '../_kit-rim/house.ts'
import { pi, sides } from '../_kit-rim/plan.ts'
import { vessel } from '../_kit-rim/ships.ts'
import { berth, deck, markets, pass, stores } from './site.ts'
export { inputs } from '../_kit-rim/model.ts'

// Whale mandibles with a swollen socket at the foot. They narrow to a flattened blade.
function jaws(w:Works,f:Frame,lamps:Form) {
  for(const s of sides) {
    const g=frame(f,0,0,0,s===1?0:pi)
    w.put('architecture-ribs-bone',matrix(g),p=>{
      const band=(t:number)=>{
        const x=4.51+1.27*Math.sin(pi*t)-4.96*t*t,y=11.3*t-1.05*t**3,z=.89*t
        const r=.64-.46*t+.29*Math.exp(-135*(t-.1)**2)
        return Array.from({length:10},(_,j)=>{
          const angle=j*pi/5,dx=r*Math.sin(angle)
          return at(x,y,z)(dx,dx*(1.83*t-.39),r*.73*Math.cos(angle))
        })
      }
      for(let i=0;i<16;i++) p.band(0xc6b495,band(i/16),band((i+1)/16),false)
      p.face(0xc6b495,band(1))
    })
    w.part('architecture-wharf-timber').block(0x463636,4.81*s,-1.38,0,2.23,1.83,2.08,f)
    solid(w.body,s*4.81,-.41,0,1.86,2.16,1.84,f)
    w.sky.rod(0xb19670,f(4.5*s,0,0),f(4.73*s,6,0),.61,5)
    w.sky.rod(0xb19670,f(4.73*s,6,0),f(.18*s,10,0),.36,5)
  }
  w.part('architecture-jaw-bone').rod(0x938575,f(-4.86,6.82,0),f(4.86,6.82,0),.31,7)
  const fixture=w.part('architecture-pendant-bronze')
  fixture.lathe(0x905535,0,0,[[5.91,.53],[6.12,.16],[6.14,.071],[6.82,.07]],8,f)
  lamps.lathe(0xff932c,0,0,[[5.06,.26],[5.45,.41],[5.91,.34]],8,f)
  fixture.lathe(0xa06543,0,0,[[4.86,.14],[5.02,.39],[5.16,.4]],8,f)
}

function stall(w:Works,f:Frame,lamps:Form) {
  const scales=w.part('architecture-balance-bronze'),oak=w.part('architecture-stall-oak')
  oak.block(0x624432,0,.77,0,4.61,.23,1.59,f)
  for(const s of sides) {
    oak.block(0x573934,s*1.84,0,0,.31,.79,1.24,f)
    oak.block(0x442e29,s*2.12,0,-1,.17,3.16,.21,f)
  }
  solid(w.body,0,0,0,4.56,1,1.5,f)
  oak.block(0x72513f,0,3.01,-.71,4.67,.25,.51,f)
  const hood=frame(f,0,0,-1.14)
  w.put('cloth-veil-wool',matrix(hood),p=>{
    p.lathe(0x97859c,0,0,[[1.06,.33],[1.29,.37],[1.43,.25],[1.65,.23],[1.82,.19],[1.86,.11]],10)
    p.block(0x201e29,0,1.52,.219,.32,.087,.051)
    p.block(0xcfb580,0,1.4,.21,.39,.12,.087)
  })
  scales.lathe(0xb78541,0,0,[[1,.24],[1.12,.15],[1.16,.053],[2.22,.061],[2.31,.11]],10,f)
  scales.rod(0xddac5b,f(-1.29,2.05,0),f(1.29,2.05,0),.063)
  for(const s of sides) {
    for(let j=0;j<3;j++) {
      const a=j*2*pi/3
      scales.rod(0xdcb97a,f(s*1.18,2.03,0),f(s*1.18+.39*Math.sin(a),1.39,.39*Math.cos(a)),.034)
    }
    scales.hollow(0xe0ad58,1.18*s,0,[[1.19,.032],[1.24,.29],[1.39,.47],[1.44,.47],[1.44,.41],[1.29,.23],[1.26,.032]],16,f)
  }
  for(let i=0;i<3;i++) scales.block(0xa96934,1.18,1.28+i*.109,0,.48-i*.044,.109,.31,f)
  lamps.lathe(0xffb347,1.71,-.72,[[2.47,.15],[2.91,.22]],8,f)
  scales.rod(0x392822,f(1.71,2.9,-.72),f(1.71,3.15,-.72),.044)
}

export const bake=build(w=>{
  const wood=w.part('architecture-wharf-timber'),lamps=new Form()
  const level=1.15-112
  for(const s of sides) {
    // A visiting galley lies across the head of the pier, 25 m either way.
    w.floor('architecture-wharf-timber',0x52424a,25.8*s,level-.84,berth-14.5,46.6,.84,20.6)
    w.floor('architecture-wharf-timber',0x433032,46*s,level-.78,berth+6,6.24,.78,20.4)
    for(let j=0;j<4;j++) for(const t of sides) {
      const x=s*(46+t*2.7),z=berth+.25+j*5
      wood.lathe(0x412832,x,z,[[level-22,.61],[level-.16,.44],[level+.58,.44],[level+.69,.31]],8)
      wood.rod(0x5a4242,[x,level-4,z],[s*46,level-.57,z+1],.26)
    }
    for(let i=0;i<11;i++) for(const z of [berth-24.5,berth-4.79]) {
      const x=(3.71+4.56*i)*s
      wood.lathe(0x3d2825,x,z,[[level-16,.47],[level+.48,.39],[level+.66,.43],[level+.74,.31]],7)
      w.sky.box(0x382a23,x,level-12,z,.81,12.6,.81)
    }
    const g=at(38*s,level-1.07,berth+8.5,s*.14)
    vessel(w,g,lamps,false)
    for(const i of [0,1,2,3]) {
      const z=8-i*15,x=stores(s,i)
      const f=at(x,0,z,-s*pi/2)
      const h=4.2+i*.77,b=5.8+i%2*.53,d=9+1.5*i
      const walls=w.part('architecture-stores-timber')
      bay(w,f,walls,0x493436,6,h,'door')
      for(const t of sides) {
        bay(w,frame(f,t*(b+3)/2,0,0),walls,0x725247,b-3,h,'light')
        walls.block(0x412d2e,t*(b-.32),-1.46,-d/2,.73,h+1.47,d,f)
        walls.block(0x3c3031,t*b,-1,-.11,.84,h+1.21,1.19,f)
        w.part('architecture-foot-granite').block(0x79655c,t*(b+1)/2,-1,.22,b-.97,1.64,.82,f)
      }
      walls.block(0x4d3939,0,-2,-d+.4,2*b,h+2,.85,f)
      const roof=w.part('architecture-roof-slate')
      hip(roof,frame(f,0,0,-d/2),0x483947,h,b+.87,d/2+1.23,6+i*.7,b+.17,.54)
      for(const t of sides) roof.block(0x58463d,0,h-.22,-d/2+t*(d/2+.23),2*b+.25,.47,.54,f)
      solid(w.body,0,-1,-d/2,2*b,h+1,d,f)
      w.sky.box(0x634848,0,-2,-d/2,2*b,h+5,d,f)
    }
  }
  jaws(w,at(0,0,5),lamps)
  for(const z of [-18,-34,-51]) jaws(w,at(pass(z),0,z,Math.atan(.538)),lamps)
  for(const x of [-13,13]) jaws(w,at(x,level,berth-9),lamps)
  for(const z of [berth-23,berth-85,berth-143]) {
    const h=deck(z)-112
    jaws(w,at(0,h,z),lamps)
    for(const s of sides) {
      wood.block(0x3f322a,s*4.81,h-11, z,1.61,11,1.59)
      wood.block(0x3e302e,s*3.83,h-.84,z,3.04,.74,1.41)
    }
  }
  for(const [x,y,z] of markets) stall(w,at(x,y,z),lamps)
  w.effect('wharf-lamps',lamps)
})
