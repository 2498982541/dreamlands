import { BufferGeometry, Float32BufferAttribute, Matrix4, Ray, Vector3, FrontSide } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import type { Document, Mesh } from '@gltf-transform/core'

// Short-range occlusion is baked once per mesh so repeats can still share all attributes.
export function shade(doc: Document) {
  const pos: number[] = [], index: number[] = []
  const transforms = new Map<Mesh, Matrix4>()
  const p = new Vector3()
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh()!
    const matrix = new Matrix4().fromArray(node.getMatrix())
    if (!transforms.has(mesh)) transforms.set(mesh, matrix)
    for (const prim of mesh.listPrimitives()) {
      const offset = pos.length / 3
      const points = prim.getAttribute('POSITION')!
      for (let i = 0; i < points.getCount(); i++) {
        p.fromArray(points.getElement(i, [])).applyMatrix4(matrix)
        pos.push(p.x, p.y, p.z)
      }
      for (const i of prim.getIndices()!.getArray()!) index.push(i + offset)
    }
  }
  const geometry = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(pos, 3)).setIndex(index)
  const tree = new MeshBVH(geometry)
  const ray = new Ray()
  const directions = Array.from({ length: 40 }, (_, i) => {
    const y = (i + .5) / 20 - 1, r = Math.sqrt(1 - y * y)
    return new Vector3(r * Math.sin(2.4 * i), y, r * Math.cos(2.4 * i))
  })
  const n = new Vector3()
  for (const [mesh, matrix] of transforms) for (const prim of mesh.listPrimitives()) {
    const points = prim.getAttribute('POSITION')!
    const normals = prim.getAttribute('NORMAL')!
    const tone = prim.getAttribute('COLOR_0')!
    for (let i = 0; i < points.getCount(); i++) {
      n.fromArray(normals.getElement(i, [])).transformDirection(matrix)
      ray.origin.fromArray(points.getElement(i, [])).applyMatrix4(matrix).addScaledVector(n, .008)
      let shadow = 0
      for (const v of directions) {
        const weight = n.dot(v)
        if (weight <= 0) continue
        ray.direction.copy(v)
        const hit = tree.raycastFirst(ray, FrontSide, .004, .8)
        if (hit) shadow += weight * (1 - hit.distance / .8)
      }
      const value = tone.getElement(i, [])[0] * Math.exp(-.102 * shadow)
      tone.setElement(i, [value, value, value])
    }
  }
}
