import { localToFrame } from '../../core/coordinates.ts'
import type { BakeContext } from '../../core/site.ts'
import { garden } from '../../flora/index.ts'
import { bakedTerrain } from '../../../tools/world/runtime.ts'

// Trees and flowers grow from the *composed* land, including banks
// in the neighbouring site's feather band. The turf between them is the open land's own.
export function gardenLands(ctx:BakeContext) {
  const world=bakedTerrain('build/assets/world'), {site}=ctx, plants=garden(ctx)
  const height=(x:number,z:number)=>{
    const [u,,v]=localToFrame(site,[x,0,z])
    return world.sample.height('surface',u,v)
  }
  const soil=(x:number,z:number)=>{
    const [u,,v]=localToFrame(site,[x,0,z])
    return world.depth(u,v)<-.34 && world.sample('surface',u,v).ground!=='road'
  }
  return {height,soil,add:plants.add,bake:plants.bake}
}
