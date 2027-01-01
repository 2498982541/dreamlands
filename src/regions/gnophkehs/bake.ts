import type { Bake } from '../../core/site.ts'
import { ground } from '../hatheg-kla/ground.ts'
import { levels, stand } from '../sarnath/sculpture.ts'
import { icefall } from './ice.ts'

export const inputs=['src/regions/sarnath/sculpture.ts','src/regions/olathoe/plan.ts','src/regions/hatheg-kla/{ground,paint}.ts',
  'build/models/beasts/{gnophkeh,ice-*}.bin','build/world-patches.json']

export const bake:Bake=async ctx=>{
  icefall(ctx,ground(ctx,540,217))
  stand(ctx,'gnophkeh',levels('gnophkeh'))
}
