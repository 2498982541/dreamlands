import { lomar } from '../olathoe/plan.ts'
import { mountain } from '../olathoe/range.ts'

export const site=lomar('mt-noton',385,'west-ridge',[
  {name:'noton',eye:[351,-276,436],target:[0,-114,0],fov:59},
  {name:'high-ice',eye:[-46,18,57],target:[14,-22,-18],fov:54},
])
site.terrain=mountain(1)
site.must=[{text:'诺顿峰',evidence:'geometry',name:'west-ridge'}]
site.matter={'ice-':'ice','frost-':'granite'}
site.climate={snow:.8,moss:0,damp:.1,dust:0,soot:0}
