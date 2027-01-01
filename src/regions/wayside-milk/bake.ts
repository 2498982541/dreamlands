import { build, half, pose, sides, type P } from '../_kit-wayside/model.ts'
import { arch, brass, gable, lamp, post, stone, stoneCat } from '../_kit-wayside/joinery.ts'
import { grove } from '../_kit-wayside/growth.ts'
export { inputs } from '../_kit-wayside/model.ts'

export const bake=build(w=>{
  const f=w.part('chapel'),foot=w.part('paw-prints')
  f.of('flagstones',()=>f.block(0xe8d6b9,0,-.5,-.6,6.6,.65,6.24))
  w.solid(0,-.5,-.6,6.6,.65,6.24)
  for(const s of sides) {
    stoneCat(f,s*3.23,3.6)
    w.solid(s*3.23,0,3.6,1,2.1,1)
    for(const z of [-2.84,1.34]) {
      post(f,s*2.52,.15,z,4.12,.33)
      w.solid(s*2.52,0,z,.7,4.5,.7)
    }
    f.of('oak',()=>f.block(0x9c5035,2.52*s,4.24,-.8,.47,.43,5.38))
    f.of('trim',()=>arch(f,0,3.43,s>0?1.34:-2.84,2.52,2.29,.22))
    f.of('oak',()=>f.beam(0x63352a,[s*2.54,3.4,1.33],[s*2.54,4.54,.13],.19))
  }
  f.at(pose(0,0,-.8),()=>gable(f,5.6,5.24,4.62,2.49,0xead4bf,0xa0553b))
  f.of('dryStone',()=>f.block(0xb0aea3,0,-.34,-2.97,5,4.89,.49))
  w.solid(0,-.29,-2.97,5.2,4.87,.51)
  f.of('bronze',()=>f.hoop(brass,0,2.95,-2.62,1.35,.069))
  const sign:P[][]=[
    [[-.86,2.41,-2.53],[.95,3.57,-2.53]],[[.08,3.02,-2.53],[-.02,3.99,-2.53]],
    [[-.32,2.74,-2.53],[-.72,3.53,-2.53]],[[.39,3.21,-2.53],[.82,2.43,-2.53]],
    [[-.12,2.88,-2.53],[.15,2.04,-2.53]],
  ]
  f.of('bronze',()=>{ for(const limb of sign)f.rod(brass,limb[0],limb[1],.099,.056,9) })
  f.turn(stone,0,-.65,[[.15,.97],[.28,.99],[.36,.7],[.71,.56],[.87,.95],[1,.99],[1,0]],16)
  w.solid(0,.14,-.65,1.54,.86,1.52)
  f.of('turquoise',()=>f.turn(0xb2e1d9,0,-.65,[[1,.33],[1.09,.3],[1.32,.71],[1.4,.72],[1.4,.64],[1.18,.31]],24))
  f.of('plain',()=>f.turn(0xfff8e4,0,-.65,[[1.36,.61],[1.36,0]],24))
  // The tracks lead away from the dish, round the corner and up the stone.
  for(let i=0;i<17;i++) {
    const x=1.56+.096*(i%2),z=.83-.29*i
    const m=i<12?pose(x,.154,z):pose(x,.35+.39*(i-12),-2.718).multiply(pose(0,0,0).makeRotationX(half))
    foot.of('plain',()=>foot.at(m,()=>{
      foot.oval(0x644736,0,0,.05,.078,.012,.064)
      for(let k=0;k<4;k++)foot.oval(0x543833,(k-1.5)*.055,0,-.042+.018*Math.abs(1.5-k),.026,.012,.032)
    }))
  }
  w.actor('light',g=>{for(const s of sides) {
    f.rod(brass,[s*1.76,4.75,-1.82],[s*1.76,3.14,-1.82],.036)
    lamp(f,g,s*1.76,2.53,-1.82,1.26)
  }})
  grove(w,[['apple',-5,-3,1.27],['thorn',6,-4,1.2],['hawthorn',-4,-1,1],['rose',4,3.7,1.3],['rose',-4,3.4,1.2]])
  w.distant.box(stone,0,-.5,-2.7,5,5,.6)
  for(const s of sides) {
    w.distant.box(stone,s*2.5,-.5,1.6,.6,5,.6)
    w.distant.face(0xa45643,[s*3.2,4.5,2*s],[s*3.2,4.5,-3.6*s],[0,7,-3.6*s],[0,7,2*s])
  }
})
