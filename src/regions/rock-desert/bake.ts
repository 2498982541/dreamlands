import type { Bake } from '../../core/site.ts'
import { desertRocks, gravel } from '../sentinels/crags.ts'
import { survey } from '../sentinels/survey.ts'

export const inputs=['build/world-patches.json','src/regions/sentinels/{stone,range,crags,survey}.ts']
export const bake: Bake = async ctx => {
  const bed=survey(ctx)
  desertRocks(ctx,bed)
  gravel(ctx,bed,true)
}
