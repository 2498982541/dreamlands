import { DataTexture, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { water } from '../../render/extensions/water.ts'
import { plain } from '../../render/material.ts'
import { realmGLSL } from '../../render/realms/index.ts'
import { loadBinary } from '../../stream/binary.ts'
import { grids } from '../../terrain/field.ts'
import type { PageCache } from '../../terrain/pages.ts'
import { oil } from '../../terrain/water.ts'
import { release } from '../../travel/shapes.ts'
import { firmament } from '../moon-fungi/sky.ts'
import { occluded } from './depth.ts'
import { ground } from './plan.ts'

// Isolated shots have no terrain stream. Sample the patch in tiles around the named views.
export async function viewer(rt:SiteRuntime) {
  const {site,root,gpu}=rt
  const town=site.id==='moon-city'
  const patches:Mesh[]=[]
  const [x,y,z]=site.origin
  const centres=town?[[0,0,530]]:[[104,-334,234],[780,-620,240],[826,-64,240]]
  for(const [cx,cz,width] of centres) {
    const n=132
    const g=new PlaneGeometry(width,width,n,n).rotateX(-Math.PI/2)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++){
      const a=cx+p.getX(i),b=cz+p.getZ(i)
      p.setXYZ(i,a-x,ground(a,b)-y,b-z)
    }
    g.computeVertexNormals()
    const land=new Mesh(g,new MeshBasicMaterial())
    land.name='lunar-crust'
    await gpu.mesh(land,{site,factory:ctx=>({...plain(ctx),
      discard:town?occluded:plain(ctx).discard,
      vertex:'void deform(inout vec3 p,inout vec3 n,inout vec3 t){vChart=p.xz;}',
      surface:realmGLSL+'vec3 surface(){return carved(normalize(vNormal),normalize(vFlow),vChart,.7,vColour,1.);}',
    })})
    patches.push(land)
  }
  const clear=town?await firmament(rt):undefined
  const bytes=new Uint8Array(await loadBinary('/world/moon.bin'))
  const {width,height}=grids.moon
  const base=new DataTexture(bytes,width,height)
  await gpu.texture(base,bytes.length)
  const sea=new Mesh(oil(),new MeshBasicMaterial())
  sea.name='oil'
  sea.visible=false
  sea.position.set(-x,-y,-z)
  await gpu.mesh(sea,{site,factory:water('oil',{frame:'moon',base,area:base,dusk:base,pages:{data:new Uint8Array()} as PageCache})})
  patches.push(sea)
  root.add(...patches)
  sea.visible=true
  return ()=>{clear?.();patches.forEach(release);base.dispose()}
}
