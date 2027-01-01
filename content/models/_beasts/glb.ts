// Writes skinned meshes that share one skeleton, empties and clips as one binary glTF.
import { Document, NodeIO, type Node } from '@gltf-transform/core'
import { Matrix4, Quaternion, Vector3 } from 'three'
import type { Mesh, Weights } from './mesh.ts'
import type { Bone, Clip } from './rig.ts'

export interface Empty { name: string; parent: string; at: Vector3 }
/** Base colour (linear), roughness, metalness. Vertex colours multiply it, so the brightest part sets the base. */
export type Palette = Record<string, [colour: [number, number, number], roughness: number, metal?: number]>
export interface Model { name: string; meshes: { name: string; mesh: Mesh }[]; bones: Bone[]; clips: Clip[]; empties: Empty[]; palette: Palette }

/** The four strongest bones; subtracting the fifth keeps weights continuous from vertex to vertex. */
function four(w: Weights) {
  const all = Object.entries(w).filter(([, x]) => x > 1e-3).sort((a, b) => b[1] - a[1]), fifth = all[4]?.[1] ?? 0
  const kept = all.slice(0, 4).map(([k, x]) => [k, x - fifth] as const), sum = kept.reduce((s, [, x]) => s + x, 0)
  return kept.map(([k, x]) => [k, x / sum] as const)
}

export async function writeGlb(path: string, { name, meshes, bones, clips, empties, palette }: Model) {
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(name), model = doc.createNode(name)
  const at = Object.fromEntries(bones.map(b => [b.name, b.at])), nodes: Record<string, Node> = {}
  const local = (b: { parent?: string; at: Vector3 }) => b.at.clone().sub(b.parent ? at[b.parent] : new Vector3()).toArray()
  scene.addChild(model)
  for (const b of bones) (b.parent ? nodes[b.parent] : model).addChild(nodes[b.name] = doc.createNode(b.name).setTranslation(local(b)))
  for (const e of empties) nodes[e.parent].addChild(doc.createNode(e.name).setTranslation(local(e)))
  const accessor = (type: 'VEC3' | 'VEC4' | 'SCALAR' | 'MAT4', array: Float32Array | Uint8Array | Uint16Array, normalized = false) =>
    doc.createAccessor().setType(type).setArray(array as Float32Array<ArrayBuffer>).setNormalized(normalized).setBuffer(buffer)
  const order = new Map(bones.map((b, i) => [b.name, i]))
  const skin = doc.createSkin(name).setSkeleton(nodes[bones[0].name])
  bones.forEach(b => skin.addJoint(nodes[b.name]))
  skin.setInverseBindMatrices(accessor('MAT4', Float32Array.from(bones.flatMap(b => new Matrix4().makeTranslation(b.at.clone().negate()).toArray()))))
  const materials = Object.fromEntries(Object.entries(palette).map(([key, [colour, roughness, metal = 0]]) =>
    [key, doc.createMaterial(key).setBaseColorFactor([...colour, 1]).setMetallicFactor(metal).setRoughnessFactor(roughness)]))

  for (const { name: own, mesh } of meshes) {
    mesh.normals()
    const out = doc.createMesh(own), count: Record<string, number> = {}
    for (const key of Object.keys(palette)) {
      const faces = mesh.faces.filter(f => f.m === key)
      if (!faces.length) continue
      count[key] = faces.length
      const ids = new Map<number, number>(), index: number[] = []
      for (const { v } of faces) for (const i of v) { if (!ids.has(i)) ids.set(i, ids.size); index.push(ids.get(i)!) }
      const used = [...ids.keys()].map(i => mesh.vertices[i]), joints: number[] = [], share: number[] = []
      for (const v of used) {
        const w = four(v.w), x = [0, 1, 2, 3].map(k => Math.round((w[k]?.[1] ?? 0) * 65535))
        x[0] = 65535 - x[1] - x[2] - x[3]
        share.push(...x)
        joints.push(...[0, 1, 2, 3].map(k => w[k] ? order.get(w[k][0]) ?? NaN : 0))
        if (joints.at(-4)! !== joints.at(-4) || w.some(([k]) => !order.has(k))) throw new Error('unknown bone in ' + JSON.stringify(v.w))
      }
      out.addPrimitive(doc.createPrimitive().setMaterial(materials[key]).setIndices(accessor('SCALAR', Uint16Array.from(index)))
        .setAttribute('POSITION', accessor('VEC3', Float32Array.from(used.flatMap(v => v.p.toArray()))))
        .setAttribute('NORMAL', accessor('VEC3', Float32Array.from(used.flatMap(v => v.n!.toArray()))))
        .setAttribute('COLOR_0', accessor('VEC4', Uint8Array.from(used.flatMap(v => [...v.c.toArray().map(c => Math.round(Math.min(1, Math.max(0, c)) * 255)), 255])), true))
        .setAttribute('JOINTS_0', accessor('VEC4', Uint8Array.from(joints))).setAttribute('WEIGHTS_0', accessor('VEC4', Uint16Array.from(share), true)))
    }
    model.addChild(doc.createNode(own).setMesh(out).setSkin(skin))
    console.log(own, mesh.faces.length, JSON.stringify(count))
  }

  for (const clip of clips) {
    const animation = doc.createAnimation(clip.name), poses = Array.from({ length: clip.frames + 1 }, (_, i) => clip.pose(i % clip.frames / clip.frames))
    const time = accessor('SCALAR', Float32Array.from(poses, (_, i) => i / clip.frames * clip.seconds)), once = accessor('SCALAR', new Float32Array([0]))
    const track = (bone: string, path: 'rotation' | 'translation', values: number[][], rest: number[]) => {
      const still = values.every(v => v.every((x, k) => Math.abs(x - values[0][k]) < 1e-5))
      if (still && values[0].every((x, k) => Math.abs(x - rest[k]) < 1e-5)) return
      const sampler = doc.createAnimationSampler().setInput(still ? once : time).setInterpolation('LINEAR')
        .setOutput(accessor(path === 'rotation' ? 'VEC4' : 'VEC3', Float32Array.from((still ? [values[0]] : values).flat())))
      animation.addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(nodes[bone]).setTargetPath(path).setSampler(sampler))
    }
    for (const b of bones) {
      const rest = local(b)
      let last = new Quaternion()
      track(b.name, 'rotation', poses.map(p => {
        const q = (p[b.name]?.turn ?? new Quaternion()).clone().normalize()
        if (q.dot(last) < 0) q.set(-q.x, -q.y, -q.z, -q.w)
        return (last = q).toArray()
      }), [0, 0, 0, 1])
      track(b.name, 'translation', poses.map(p => (p[b.name]?.move ?? new Vector3()).toArray().map((x, k) => x + rest[k])), rest)
    }
  }
  await new NodeIO().write(path, doc)
}
