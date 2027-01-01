import type { BakeContext } from '../../core/site.ts'
import { Body, Onyx, copies, emit, wall, gold, trim, pose, range, sides } from '../_kit-onyx/carving.ts'
import { highGate } from '../_kit-onyx/arches.ts'
import type { Houses } from '../_kit-onyx/houses.ts'
import { grade, balustrade, flight } from '../_kit-onyx/road.ts'
import { quay, crown, hill } from './plan.ts'

export function street(ctx:BakeContext,b:Body,houses:Houses) {
  const g=new Onyx(), road=new Onyx()
  g.at(pose(0,quay,130),()=>highGate(g,3.1))
  for(const s of sides) {
    b.box(s*7.15,quay,130,4.1,18.5,5.12)
    b.box(s*7.42,quay,130,3.54,2.7,10.3)
    const x=s*47.95
    g.slab(wall,x,quay-.41,130,77.6,7.9,3.65,.19)
    g.slab(trim,x,quay+7.44,130,77.95,.46,4.19)
    g.box(gold,x,quay+7.14,130,77.9,.19,3.91)
    b.box(x,quay,130,77.6,7.8,3.65)
    for(let i=0;i<9;i++) {
      g.slab(trim,s*(12+i*8.86),quay,130,2.46,8.27,4.62)
      g.point(s*(12+i*8.86),quay+8.21,130,.71)
    }
  }
  emit(ctx,'city-gate',g)
  grade(road,b,0,145,quay,110,19,0)
  grade(road,b,0,126,quay,9.4,52,crown-quay)
  grade(road,b,0,74,crown,110,10,0)
  grade(road,b,0,64,crown,9.4,28,-crown)
  for(const s of sides) {
    flight(road,b,s*6.54,126,quay,3.68,52,crown-quay)
    flight(road,b,s*6.54,36,0,3.68,28,crown,Math.PI)
    grade(road,b,s*31.69,126,quay,46.62,52,crown-quay)
    grade(road,b,s*31.69,64,crown,46.62,28,-crown)
    for(const [i,z] of [116,101,85,69,53,39].entries()) {
      const design=(s>0?[1,3,5,2,4,1]:[0,2,6,3,5,0])[i]
      const k=i===5?.79:.916
      houses.add(s*(10.9+k*6),hill(z),z,-s*Math.PI/2,design,k)
    }
  }
  for(const [z,l,d,n] of [[126,52,quay-crown,10],[64,28,crown,5]]) {
    const scale=l/n
    const mats=sides.flatMap(s=>range(n,i=>{
      const v=z-(i+.5)*scale
      return pose(s*5.03,hill(v),v,-Math.PI/2)
    }))
    copies(ctx,'bannister-'+z,mats,m=>balustrade(m,scale,d/l),32)
  }
  emit(ctx,'paved-way',road)
}
