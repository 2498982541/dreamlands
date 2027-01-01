import type { Bake } from '../../core/site.ts'
import { ground } from '../hatheg-kla/ground.ts'
import { face } from './site.ts'
import { outcrop,akurion } from './stone.ts'
import { fringe,inputs } from '../sarnath/reeds.ts'
export {inputs}

export const bake:Bake=async ctx=>{
  const bed=ground(ctx,128,257)
  const rock=akurion(true)
  ctx.mesh(rock.surface('grey-rock'))
  ctx.collider('faults',rock.geometry())
  const g=outcrop('crest',[[-8,-2,0,27,45,0],[10,-4,-2,22,38,-6],[28,-6,-9,17,26,-11],[36,-9,-16,8,10,-3]],14)
  ctx.silhouette(g.surface('crest',[face,0,0]))
  fringe(ctx,bed,[-82,-77,48,70])
}
