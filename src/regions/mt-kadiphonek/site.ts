import { lomar } from '../olathoe/plan.ts'
import { mountain } from '../olathoe/range.ts'

export const site=lomar('mt-kadiphonek',435,'east-ridge',[
  {name:'kadiphonek',eye:[-515,-371,542],target:[0,-154,0],fov:54},
  {name:'summit',eye:[-95,51,-63],target:[0,-32,0],fov:57},
])
site.terrain=mountain(-1)
site.must=[{text:'卡迪弗尼克峰',evidence:'geometry',name:'east-ridge'}]
site.matter={'ice-':'ice','frost-':'granite'}
site.climate={snow:.8,moss:0,damp:.1,dust:0,soot:0}
