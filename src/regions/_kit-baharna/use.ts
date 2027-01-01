import { InstancedMesh } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import type { MaterialFactory } from '../../render/material.ts'
import { ranges } from '../../stream/cells.ts'

export async function mount(rt:SiteRuntime,factory:MaterialFactory,reach:Record<string,number>) {
  await Promise.all(rt.root.children.map(async pivot=>{
    if(!pivot.children.length) {
      const surface=await rt.use(pivot.name,factory)
      // Lay the retaining walls down before the distant landscape.
      if(['bridges','stair-street','houses','clay-brick','archway'].includes(pivot.name))
        for(const mesh of surface.children) mesh.renderOrder=-1
      // Unloading retires meshes individually. An empty wrapper would survive
      // and make this pivot look like a populated instance cell on re-entry.
      pivot.add(...surface.children)
      return
    }
    const far=reach[pivot.name]
    if(far) for(const mesh of pivot.children as InstancedMesh[]) {
      const limit=far+mesh.boundingSphere!.radius
      ranges.set(mesh,d=>{ mesh.visible=d<limit })
    }
  }))
}

// Preserve the ordinary clock everywhere except the standalone picture sheets.
export function sheet(rt:SiteRuntime,hours:readonly number[]) {
  const query=new URLSearchParams(location.search)
  if(query.get('shot')!==rt.site.id) return
  const hour=hours[Number(query.get('view'))]
  return rt.events.on('tick',({clock})=>{ clock.hours=24*13+hour })
}
