import type { Attach } from '../../core/site.ts'
import { air } from '../olathoe/air.ts'
import { distanceBands } from '../olathoe/marble.ts'

export const attach:Attach=rt=>{
  distanceBands(rt)
  return air(rt,530)
}
