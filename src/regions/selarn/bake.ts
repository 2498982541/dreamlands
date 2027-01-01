import type { Bake } from '../../core/site.ts'
import { village } from '../_kit-onyx/village.ts'
export { inputs } from '../_kit-onyx/carving.ts'

export const bake:Bake=async ctx=>village(ctx,false)
