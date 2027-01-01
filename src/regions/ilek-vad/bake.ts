import type { Bake } from '../../core/site.ts'
import { show } from '../_kit-baharna/stone.ts'
import { Palace } from './masonry.ts'
import { cliffs } from './glass.ts'
import { court } from './plan.ts'
import { roads } from './ways.ts'
import { town } from './town.ts'

export const inputs=['src/regions/_kit-baharna/stone.ts','src/regions/_kit-basalt/carving.ts','src/terrain/decks.ts']
export const bake:Bake=async ctx=>{
  const palace=new Palace()
  cliffs(ctx,palace)
  roads(palace)
  show(ctx,'opal-throne',town(palace))
  show(ctx,'turrets',palace.towers,court)
  show(ctx,'houses-of-the-brow',palace.city)
  palace.bake(ctx)
}
