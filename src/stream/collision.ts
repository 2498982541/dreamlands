import { BufferAttribute, BufferGeometry } from 'three'
import { MeshBVH, type SerializedBVH } from 'three-mesh-bvh'

export function decodeColliders(buffers: ArrayBuffer[]) {
  const worker = new Worker(new URL('./collision.worker.ts', import.meta.url), { type: 'module' })
  type Entry = { buffer: ArrayBuffer; tree: SerializedBVH }
  return new Promise<MeshBVH[]>((resolve, reject) => {
    worker.onerror = reject
    worker.onmessage = ({ data }: MessageEvent<Entry[]>) => {
      worker.terminate()
      resolve(data.map(({ buffer, tree }) => {
        const geometry = new BufferGeometry()
        geometry.setAttribute('position', new BufferAttribute(new Float32Array(buffer), 3))
        return MeshBVH.deserialize(tree, geometry)
      }))
    }
    worker.postMessage(buffers, buffers)
  })
}
