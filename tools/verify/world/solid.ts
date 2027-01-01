import { readBinary } from '../../bake/binary.ts'
import { readFileSync } from 'node:fs'
import { BufferAttribute, BufferGeometry } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import type { AssetManifest } from '../../../src/core/assets.ts'
import type { SiteDef } from '../../../src/core/site.ts'

export function solid(site:SiteDef,root='build/assets') {
  const dir=root+'/sites/'+site.id+'/'
  const manifest:AssetManifest=JSON.parse(readFileSync(dir+'manifest.json','utf8'))
  const colliders=manifest.colliders.map(({path})=>{
    const bytes=readBinary(dir+path)
    const g=new BufferGeometry().setAttribute('position',new BufferAttribute(new Float32Array(bytes.buffer,bytes.byteOffset,bytes.length/4),3))
    return new MeshBVH(g)
  })
  return {...site,colliders,manifest}
}
