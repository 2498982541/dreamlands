import { garden } from '../../flora/index.ts'
import type { Kind } from '../../flora/kinds.ts'
import type { Yard } from './model.ts'

export function grove(w:Yard,trees:[Kind,number,number,number][]) {
  const plants=garden(w.ctx)
  for(const [kind,x,z,k] of trees)plants.add(kind,x,-.12,z,w.rand()*6.28,k)
  plants.bake()
}
