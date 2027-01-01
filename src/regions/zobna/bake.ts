import { at, build, frame, matrix, outcrops, pose, solid, type Works } from '../_kit-rim/model.ts'
import { arch } from '../_kit-rim/house.ts'
import { pi, sides } from '../_kit-rim/plan.ts'
import { cut, glacier, mantle } from './site.ts'
import { inputs as kit } from '../_kit-rim/model.ts'
import { inputs as yard, blanket } from '../_kit-west/yard.ts'
import { drift } from '../../terrain/grain.ts'
export const inputs=[...kit,...yard]

function crown(w:Works,x:number,z:number,r:number,h:number,rise:number) {
  const f=at(x,glacier(x,z),z,r)
  const stone=w.part('architecture-crown-marble'),frost=w.part('cap-snow')
  stone.lathe(0xc4c8d0,0,0,[[-8,r+.46],[h-.6,r],[h-.31,r+.36],[h,r+.26]],16,f)
  solid(w.body,0,-4,0,1.64*r,h+4,r*1.64,f)
  const top=h+4.68
  for(let i=0;i<8;i++) {
    const a=i*pi/4
    const g=frame(f,r*.86*Math.sin(a),h,r*.86*Math.cos(a),a)
    w.put('architecture-shaft-marble',matrix(g),p=>{
      p.lathe(0xe7e6d6,0,0,[[0,.64],[.23,.64],[.28,.53],[.56,.4],[3.6,.32],[3.72,.42],[4.04,.56]],9)
      p.block(0xbfc0bc,0,4.04,0,1.29,.65,1.29)
    })
    const m=frame(f,r*.792*Math.sin(a+pi/8),h,r*.792*Math.cos(a+pi/8),a+pi/8)
    arch(stone,m,0xcfd3cc,r*.272,3.01,.42,.39,9)
  }
  stone.lathe(0xc2bead,0,0,[[top-.21,r+.26],[top,r+.56],[top+.48,r+.56],[top+.74,r+.33]],16,f)
  if(rise) {
    const profile=Array.from({length:9},(_,i):[number,number]=>[top+.75+rise*Math.sin(i*.19),r*Math.cos(i*.19)])
    frost.lathe(0xcde3eb,0,0,profile,18,f)
    stone.lathe(0x9e9276,0,0,[[top+rise+.6,.5],[top+rise+1,.56],[top+rise+2.86,.09]],8,f)
  } else {
    for(let i=0;i<12;i++) {
      const a=i*pi/6
      frost.block(0xcfdae4,0,top+.76,r,1.42,1.14,.89,frame(f,0,0,0,a))
    }
  }
  w.sky.lathe(0xd0dfe3,0,0,[[-8,r],[top+.74,r+.29],[top+rise+.9,rise?.73:r]],10,f)
}

export const bake=build(w=>{
  const ice=w.part('architecture-shaft-ice')
  const wall=w.part('architecture-hall-marble')
  // The roof of the hall is snow like the rest, open only over the stair.
  blanket(w.ctx,'cap-drift-snow',mantle,(x,z)=>Math.min(5.4+3.4*(drift(x,z,6)-.5)-cut(x,z),Math.max(Math.abs(x)-3.4,-30.2-z,z+5.8)),[-21.5,-66,21.5,2],1.075,0xffffff,true)
  // Centre of the excavation is open to the sky down to the first vault.
  for(const s of sides) {
    w.floor('cap-snow',0xc6dce6,s*9.5,-.9,-16.52,12,.92,26.04)
    w.floor('architecture-shaft-ice',0x367b9e,s*4.56,-11.83,-17.78,2.12,11.1,23.61)
    for(let j=0;j<7;j++) {
      const z=-7.84-j*3.24
      const f=at(s*3.51,0,z,s<0?pi:0)
      ice.lathe(j%2?0x4284aa:0x5897ab,0,0,[[-11,.48],[-3,.31],[-.52,.55],[.12,.76],[1.4,.43],[1.75,.11]],6,f)
    }
    w.floor('architecture-hall-marble',0xb3bec6,s*8.34,-11.75,-42,1.85,11.1,26.4)
    for(let j=0;j<4;j++) {
      const z=-32.6-j*6.2
      wall.lathe(0xc6cbd5,6*s,z,[[-10.1,.91],[-9.76,.94],[-9.48,.79],[-9.17,.56],[-4.4,.45],
        [-4.2,.73],[-3.7,.85],[-3.38,.93]],10)
      solid(w.body,s*6,-10.1,z,1.27,7,1.27)
      wall.block(0x7c989f,6*s,-3.38,z,1.6,2.7,5.21)
    }
    w.floor('architecture-shaft-ice',0x548daa,s*5.94,-11.7,-29.82,4.89,10.98,1.09)
  }
  w.floor('architecture-shaft-ice',0x548daa,0,-11.75,-5,7,.84+10.17,2.05)
  w.floor('cap-snow',0xdbe3e9,0,-.9,-5,7,.92,2)
  w.floor('cap-snow',0xc6dce6,0,-.9,-45.12,31,.92,31.16)
  w.floor('architecture-shaft-ice',0x5693ac,0,-11.75,-54.7,16,11,2.64)
  w.floor('architecture-floor-flagstones',0x748098,0,-11.88,-42.67,16.4,1.8,26.3)
  for(let j=0;j<56;j++) {
    const z=-6.21-.42*j,y=-(j+1)*.18
    w.put('architecture-stair-ice',pose(0,y,z),p=>p.block(0x77adc7,0,-.53,0,7,.53,.42))
  }
  w.body.quad([-3.5,.08,-6],[3.5,.08,-6],[3.5,-10.08,-29.52],[-3.5,-10.08,-29.52])
  // The snow of the hill lies on slabs. From the hall one sees only these.
  w.floor('architecture-hall-marble',0x7f8b96,0,-1.01,-43.1,17.6,.11,26.6)
  for(const z of [-33,-39,-45,-51]) {
    arch(wall,at(0,-10.08,z),0xb9bcbc,5.44,3.12,.76,.55)
    wall.block(0x8995a0,0,-1.74,z,13,.9,1.42)
  }
  const oak=w.part('architecture-table-oak')
  for(const z of [-39,-47]) {
    const bronze=w.part('architecture-sconce-bronze')
    bronze.lathe(0xcf9954,0,z,[[-9.16,.37],[-9.07,.26],[-9,.081],[-8.26,.086],[-8.12,.39],[-8,.41]],10)
  }
  w.floor('architecture-table-oak',0x6b4732,0,-9.34,-43,3.22,.18,13.9)
  for(const s of sides) for(let i=0;i<6;i++) {
    const z=-37.46-2.19*i
    oak.block(0x634536,1.3*s,-10.09,z,.23,.75,.23)
    w.put('architecture-places-bronze',pose(.97*s,-9.16,z,s*pi/2),p=>{
      p.lathe(0xd09248,0,0,[[0,.28],[.06,.36],[.13,.43],[.14,.36],[.09,.29]],12)
      p.lathe(0xdfad65,.48,-.32,[[0,.13],[.04,.17],[.08,.046],[.2,.05],[.31,.14],[.46,.16],[.46,.12],[.34,.09]],10)
    })
  }
  for(const [x,z,r,h,v] of [[-14,11,5.8,2.4,6],[20,14,4.7,-.74,3.4],[-23,-34,4.5,5.3,5],
    [25,-27,4.1,2.4,0],[45,3,5.3,4,7.8],[-39,29,4.13,1.4,0],[0,-73,7.2,8.4,6.3],[-53,-19,3.8,-.8,3.7],
    [38,-55,4.3,1.4,6],[-41,-57,4.7,5,0]]) crown(w,x,z,r,h,v)
  outcrops(w,'rock-ice',0x88bdce,glacier,[[-23,5,3],[30,7,4],[-8,24,2],[-11,-64,3.4],
    [38,-26,5],[26,-38,2.4],[20,-18,3.4],[-25,-25,4],[-8,-9,1.5],[12,-26,1.4]])
})
