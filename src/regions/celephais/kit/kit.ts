import { NodeIO } from '@gltf-transform/core'
import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import { step } from '../../../core/mesh.ts'
import { strokes } from '../../../../tools/bake/strokes/index.ts'
import type { PartName, Surface } from './parts.ts'

export const statuesFile = 'build/models/statues.glb'
const root = (await new NodeIO().read(statuesFile)).getRoot()

// Quantisation can turn slivers inside out. Keep the sculptor's smooth
// normals and orient the grid triangles before growing stroke charts.
function orient(g: BufferGeometry) {
  const { position, normal } = g.attributes
  const p = new Vector3(), q = new Vector3(), r = new Vector3(), n = new Vector3()
  for (let i=0;i<position.count;i++) {
    p.fromBufferAttribute(position,i).divideScalar(step).round().multiplyScalar(step)
    position.setXYZ(i,p.x,p.y,p.z)
  }
  const faces = g.index!.array
  for (let i=0;i<faces.length;i+=3) {
    const a = faces[i], b = faces[i+1], c = faces[i+2]
    p.fromBufferAttribute(position,a)
    q.fromBufferAttribute(position,b).sub(p)
    r.fromBufferAttribute(position,c).sub(p)
    const face = q.cross(r)
    if ([a,b,c].every(j => n.fromBufferAttribute(normal,j).dot(face)<0)) {
      faces[i+1] = c
      faces[i+2] = b
    }
  }
}

// A narrow fold can lose all chart area when phase is rounded to float32.
// Split those triangles at the crease and unwrap them in their own tangent plane.
function cutFolds(g: BufferGeometry) {
  const f = g.index!.array, uv = g.attributes.strokeUv
  const cuts: number[] = []
  for (let i=0;i<f.length;i+=3) {
    const a = f[i], b = f[i+1], c = f[i+2]
    if ((uv.getX(b)-uv.getX(a))*(uv.getY(c)-uv.getY(a)) ===
        (uv.getX(c)-uv.getX(a))*(uv.getY(b)-uv.getY(a))) cuts.push(i)
  }
  if (!cuts.length) return g
  const first = uv.count
  for (const [key,attr] of Object.entries(g.attributes)) {
    const out = new Float32BufferAttribute((first+3*cuts.length)*attr.itemSize,attr.itemSize)
    out.copyArray(attr.array)
    cuts.forEach((i,j) => {
      for (let k=0;k<3;k++) for (let c=0;c<attr.itemSize;c++)
        out.setComponent(first+3*j+k,c,attr.getComponent(f[i+k],c))
    })
    g.setAttribute(key,out)
  }
  const { position, strokeUv, flow } = g.attributes
  cuts.forEach((i,j) => {
    const a = first+3*j
    const p = new Vector3().fromBufferAttribute(position,a)
    const u = new Vector3().fromBufferAttribute(position,a+1).sub(p).normalize()
    const v = new Vector3().fromBufferAttribute(position,a+2).sub(p).projectOnPlane(u).normalize()
    for (let k=0;k<3;k++) {
      const d = new Vector3().fromBufferAttribute(position,a+k).sub(p)
      strokeUv.setXY(a+k,d.dot(u),d.dot(v))
      flow.setXYZ(a+k,u.x,u.y,u.z)
      f[i+k] = a+k
    }
  })
  return g
}

export function statue(name: PartName): Surface[] {
  const node = root.listNodes().find(n => n.getName()===name)!
  const matrix = new Matrix4().fromArray(node.getWorldMatrix())
  return node.getMesh()!.listPrimitives().map(primitive => {
    const material = primitive.getMaterial()!.getName() as 'marble' | 'bronze'
    const g = new BufferGeometry()
    for (const key of ['POSITION','NORMAL'])
      g.setAttribute(key.toLowerCase(),new Float32BufferAttribute(primitive.getAttribute(key)!.getArray()!,3))
    g.setIndex(Array.from(primitive.getIndices()!.getArray()!))
    g.applyMatrix4(matrix)
    orient(g)
    const [r,green,b] = primitive.getMaterial()!.getBaseColorFactor()
    const occlusion = primitive.getAttribute('COLOR_0')!
    const count = g.attributes.position.count
    const colours = new Float32BufferAttribute(new Float32Array(3*count),3)
    const tones = new Float32BufferAttribute(new Float32Array(2*count),2)
    for (let i=0;i<count;i++) {
      colours.setXYZ(i,r,green,b)
      tones.setXY(i,0,occlusion.getElement(i,[])[0])
    }
    g.setAttribute('color',colours)
    g.setAttribute('inkTone',tones)
    return { material, geometry: cutFolds(strokes(g,{axis:[0,1,0]})) }
  })
}
