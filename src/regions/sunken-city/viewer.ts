import { DataTexture, Mesh, MeshBasicMaterial } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { stableId } from '../../core/random.ts'
import { water } from '../../render/extensions/water.ts'
import type { PageCache } from '../../terrain/pages.ts'
import { ocean } from '../../terrain/water.ts'
import { release, upload } from '../../travel/shapes.ts'
import { galley, gangway } from '../../vehicles/galley.ts'
import { painted } from '../../vehicles/paint.ts'

// A shot loads only the site. Supply the sea shader with the offshore
// depth and fetch at the ship, and set its clock to the full moon.
export async function viewer({site,root,gpu,events}:SiteRuntime) {
  const ship=galley(false)
  ship.root.position.set(0,34,0)
  ship.ship.position.z=gangway('galley').offset
  ship.animate(0,0)
  await upload(ship.root,gpu,site,painted())
  root.add(ship.root)
  const [base,area,dusk]=[[176,92,114,0],[0,0,0,128],[0,0,0,0]]
    .map(bytes=>new DataTexture(new Uint8Array(bytes),1,1))
  await Promise.all([base,area,dusk].map(t=>gpu.texture(t,4)))
  const sea=new Mesh(ocean(),new MeshBasicMaterial())
  sea.name='ocean'
  sea.position.set(...site.origin).negate()
  const factory=water('sea',{frame:'surface',base,area,dusk,pages:{data:new Uint8Array()} as PageCache})
  await gpu.mesh(sea,{site,factory:ctx=>{
    ctx.uniforms.uId.value=stableId('world/ocean')
    return factory(ctx)
  }})
  root.add(sea)
  const off=events.on('tick',({clock})=>{clock.hours=336})
  return ()=>{
    off()
    release(ship.root)
    release(sea)
    for(const t of [base,area,dusk]) t.dispose()
  }
}
