import type { SiteRuntime } from '../core/site.ts'
import { life } from '../render/extensions/life.ts'
import { families, type Family, type Group } from './data.ts'
import { group } from './motion.ts'

export async function attachLife(rt:Pick<SiteRuntime,'site'|'gpu'>,groups:readonly Group[]) {
  const world=life(rt.gpu)
  const requests=[]
  for(const family of Object.keys(families) as Family[]) {
    const names:readonly string[]=families[family]
    const items=groups.filter(g=>names.includes(g.kind))
    if(items.length) requests.push(world.add(rt.site,family,models=>
      items.flatMap(g=>group(rt.site,g,models[g.kind],family))))
  }
  const remove=await Promise.all(requests)
  return ()=>{ for(const release of remove) release() }
}
