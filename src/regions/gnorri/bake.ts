import type { Bake } from '../../core/site.ts'
import { show, Stone } from '../_kit-baharna/stone.ts'
import { gallery } from './galleries.ts'
import { labyrinth } from './maze.ts'
import { builders } from './builders.ts'

export const inputs=['src/regions/_kit-baharna/stone.ts','src/regions/_kit-basalt/carving.ts',
  'src/regions/ilek-vad/{plan,masonry}.ts','src/regions/sarnath/sculpture.ts','build/models/beasts/builder.bin']
export const bake:Bake=async ctx=>{
  gallery(ctx)
  labyrinth(ctx)
  builders(ctx)
  const green=new Stone()
  green.quad(0x487582,[-246,.78,-149],[-246,.78,159],[147,.78,159],[147,.78,-149])
  show(ctx,'green-sea',green)
}
