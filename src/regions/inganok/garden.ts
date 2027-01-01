import { garden } from '../../flora/index.ts'
import type { BakeContext } from '../../core/site.ts'
import { random } from '../../core/random.ts'
import { Onyx, Body, pose, emit, gold, trim, ink, wall, inlaid, rough, sides, copies, range } from '../_kit-onyx/carving.ts'
import { highGate, arcade } from '../_kit-onyx/arches.ts'
import { dome, needle } from '../_kit-onyx/roofs.ts'
import { flight } from '../_kit-onyx/road.ts'
import { fountains } from '../_kit-onyx/fountain.ts'
import { shrine } from './plan.ts'

export function palace(ctx:BakeContext,b:Body) {
  const m=new Onyx(1),roof=new Onyx(),court=new Onyx(),gate=new Onyx(1)
  const beds=garden(ctx),rng=random('Garden of the Veiled King')
  const pool=[pose(-28,0,4),pose(27,0,-14),pose(-32,0,20,0,.79),pose(32,0,20,0,.84)]
  flight(court,b,95,35,0,9.19,32,shrine)
  for(const s of sides) for(let j=0;j<4;j++) {
    const x=95+s*5.369,z=31-8*j
    court.slab(wall,x,-.27,z,1.66,5.136+j*3.6,8.09)
    court.point(x,4.816+j*3.6,z+3.242,.724)
    b.box(x,0,z,1.71,4.81+j*3.6,8.13)
  }
  court.slab(rough,95,-1.7,-35,53,15.794,76,.196)
  court.slab(trim,95,shrine-.402,-35,53.28,.402,76.12,.116)
  b.box(95,-1.7,-35,53,shrine+1.7,76)
  gate.at(pose(95,shrine,.355),()=>highGate(gate,1.834))
  for(const s of sides) {
    b.box(95+s*4.236,shrine,.355,2.317,11.01,5.042)
    const x=95+s*15.777
    court.slab(wall,x,shrine,1,21.27,6.822,2.394)
    court.slab(trim,x,shrine+6.73,1,21.4,.343,2.734)
    b.box(x,shrine,1,21.27,7.061,2.394)
    for(let i=0;i<5;i++) {
      const z=-4.8-7.79*i
      court.pillar(95+s*18.28,shrine,z,.46,5.768)
      b.post(95+s*18.28,shrine,z,.536,5.768)
      court.slab(inlaid,95+s*24.696,shrine,z,1.47,6.642,7.866)
      b.box(95+s*24.692,shrine,z,1.48,6.642,7.873)
      for(let j=-3;j<=3;j++) for(const sign of sides)
        court.rod(gold,[95+s*23.87,shrine+.154,z+j-.68*sign],[95+s*23.87,shrine+6.054,z+j+.68*sign],.044)
      for(let j=0;j<6;j++) beds.add('vine',95+s*23.44,shrine+j*.73,z+j-.61,.8,1.33)
    }
    const x0=95+s*21.43
    court.slab(trim,x0,shrine+5.734,-20.56,7.62,.56,40.18)
    court.slab(ink,x0,shrine+6.22,-20.56,7.93,.464,40.476)
    for(const z of [-8.16,-32.4]) {
      const x=95+s*10.64
      court.slab(inlaid,x,shrine,z,11.077,.588,6.186,.143)
      b.box(x,shrine,z,11.07,.588,6.18)
      beds.add('magnolia-tree',x,shrine+.458,z,s*1.47,.83)
      for(let i=0;i<24;i++) beds.add(i%3?'rose':'iris',x+(rng()-.5)*10.621,shrine+.59,z+(rng()-.5)*5.617,rng()*6.28,.856+rng())
      for(const k of sides) beds.add('cypress',x+k*4.51,shrine+.43,z,.421,.76)
    }
    pool.push(pose(95+s*10.666,shrine,-20.181,0,1.22))
    for(const k of sides) {
      const x=95+s*4.987,z=-20.231+k*5.126
      court.pillar(x,shrine,z,.286,2.688)
      court.turn(gold,x,z,[[shrine+2.681,.298],[shrine+2.824,.747],[shrine+3.123,.82],[shrine+3.185,.26]],14)
      court.point(x,shrine+3.152,z,.365)
      b.post(x,shrine,z,.377,2.92)
    }
  }
  copies(ctx,'pleasure-walk',sides.flatMap(s=>range(4,j=>pose(95+s*18.3,shrine,-8.697-j*7.79,Math.PI/2))),
    p=>arcade(p,7.79,2.81,2.246,.773),45)

  m.slab(wall,0,0,0,46,13.737,29.833,.475)
  m.slab(inlaid,0,13.56,0,46.852,1.077,30.423,.177)
  b.box(95,shrine,-57,46.557,15.05,30.112)
  for(let i=-4;i<=4;i++) {
    const x=i*4.91
    m.at(pose(x,0,15.444),()=>{
      m.tympanum(inlaid,0,4.939,1.831,7.421,3.416,13.597,8)
      m.lancet(ink,0,0,-.473,1.832,7.432,3.422)
      m.reveal(1.831,7.421,3.416,8,[[0,-.51],[0,.061,trim],[.126,.167,gold],[.387,.083,wall]])
      m.tree(0,.942,-.211,1.47,8.728)
      m.pillar(2.324,0,.11,.369,13.63)
    })
  }
  for(const s of sides) for(const t of sides) {
    const x=s*17.178,z=t*9.655
    m.turn(trim,x,z,[[13.811,5.63],[15.917,5.366],[16.107,5.73]],16)
    m.at(pose(x,0,z),()=>dome(m,5.643,18.244,t>0?0:1))
    m.at(pose(s*21.18,13.641,t*13.018),()=>needle(m,1.34,15.184))
  }
  m.turn(trim,0,0,[[14.023,12.24],[15.261,12.53],[15.541,12.06],[17.639,11.557],[17.961,11.622]],48)
  dome(roof,12.194,6.48,0)
  emit(ctx,'palace-polishedOnyx',m,[95,shrine,-57])
  emit(ctx,'shantak-dome-polishedOnyx',roof,[95,shrine+15.62,-57])
  emit(ctx,'royal-gate',gate)
  emit(ctx,'pleasure-garden',court)
  fountains(ctx,pool)
  for(const mat of pool) b.post(mat.elements[12],mat.elements[13],mat.elements[14],3.56*mat.elements[0],1.05)
  beds.bake()
}
