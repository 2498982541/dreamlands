import { bakedTerrain } from '../../../tools/world/runtime.ts'
import type { BakeContext } from '../../core/site.ts'
import { plainGrid } from './range.ts'

export type Bed = (x:number,z:number)=>number

export function survey(ctx:BakeContext):Bed {
  const {sample}=bakedTerrain('build/assets/world')
  const [east,level,south]=ctx.site.origin
  const bed:Bed=(x,z)=>sample('surface',east+x,south+z).height-level

  // Standalone views have no world rings. Store just the relief behind the shot.
  const {x,z,cols,rows}=plainGrid(ctx.site.id)
  const field=new Float32Array(cols*rows)
  for(let j=0;j<rows;j++) for(let i=0;i<cols;i++)
    field[j*cols+i]=bed(x[i],z[j])
  ctx.texture('relief',cols,rows,new Uint8Array(field.buffer))
  return bed
}
