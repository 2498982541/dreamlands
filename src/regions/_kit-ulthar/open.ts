import { InstancedMesh, type DataTexture } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { plain } from '../../render/material.ts'
import { ranges } from '../../stream/cells.ts'
import { reach } from './reach.ts'
import { valley } from './paint.ts'

export function floats({textures}:SiteRuntime,name:string) {
  const rows=[...textures].filter(([k])=>k.startsWith(name+'/')).map(([k,t])=>[Number(k.split('/')[2]),t as DataTexture] as const).sort((a,b)=>a[0]-b[0])
  const bytes=new Uint8Array(rows.reduce((n,[,t])=>n+t.image.data!.byteLength,0))
  let at=0
  for(const [,t] of rows) {
    bytes.set(t.image.data as Uint8Array,at)
    at+=t.image.data!.byteLength
  }
  return new Float32Array(bytes.buffer)
}

export async function open(rt:SiteRuntime) {
  const names=rt.root.children.map(c=>c.name)
  await Promise.all(names.filter(n=>n.startsWith('shell-')).map(async name=>{
    rt.root.getObjectByName(name)!.add(await rt.use(name,ctx=>valley(ctx,plain(ctx))))
  }))
  for(const pivot of rt.root.children) {
    const far=reach[pivot.name] ?? (/^foliage-(meadow|grass|iris|lavender|rose)/.test(pivot.name)?38:0)
    if(far) for(const mesh of pivot.children) if(mesh instanceof InstancedMesh) {
      const radius=mesh.boundingSphere!.radius, before=ranges.get(mesh)
      ranges.set(mesh,d=>{
        mesh.visible=d<far+radius
        before?.(d)
      })
    }
  }
}
