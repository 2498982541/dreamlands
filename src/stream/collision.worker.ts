import { BufferAttribute, BufferGeometry } from 'three'
import { MeshBVH } from 'three-mesh-bvh'

self.onmessage = ({ data }: MessageEvent<ArrayBuffer[]>) => {
  const trees = data.map(buffer => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(buffer), 3))
    const tree = MeshBVH.serialize(new MeshBVH(geometry), { cloneBuffers: false })
    return { buffer, tree }
  })
  const transfers = trees.flatMap(({ buffer, tree }) => [buffer, ...tree.roots, tree.index!.buffer])
  self.postMessage(trees, { transfer: transfers })
}
