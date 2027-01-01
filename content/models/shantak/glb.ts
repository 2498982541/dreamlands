// Writes the mesh, its skeleton and the clips as one binary glTF.
import { Document, NodeIO, type Node } from '@gltf-transform/core'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { MATERIALS, type Mesh, type Weights } from './mesh.ts'

/** `rest` is the orientation of a bone that needs axes of its own; its parent has none. */
export interface Bone { name: string; parent?: string; at: Vector3; rest?: Quaternion }
export type Pose = Record<string, { turn?: Quaternion; move?: Vector3; scale?: Vector3 }>
export interface Clip { name: string; seconds: number; frames: number; pose: (phase: number) => Pose }

/** The four strongest bones; subtracting the fifth keeps weights continuous from vertex to vertex. */
function four(w: Weights) {
  const all = Object.entries(w).filter(([, x]) => x > 1e-4).sort((a, b) => b[1] - a[1]), fifth = all[4]?.[1] ?? 0
  const kept = all.slice(0, 4).map(([k, x]) => [k, x - fifth] as const), sum = kept.reduce((s, [, x]) => s + x, 0)
  return kept.map(([k, x]) => [k, x / sum] as const)
}

export async function writeGlb(path: string, mesh: Mesh, eyes: Mesh, bones: Bone[], clips: Clip[], seat: { parent: string; at: Vector3 }) {
  mesh.normals(); eyes.normals()
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene('shantak')
  const at = Object.fromEntries(bones.map(b => [b.name, b.at])), nodes: Record<string, Node> = {}
  const local = (b: { parent?: string; at: Vector3 }) => b.at.clone().sub(b.parent ? at[b.parent] : new Vector3()).toArray()
  const model = doc.createNode('shantak')
  scene.addChild(model)
  for (const b of bones) {
    nodes[b.name] = doc.createNode(b.name).setTranslation(local(b))
    if (b.rest) nodes[b.name].setRotation(b.rest.toArray())
    ;(b.parent ? nodes[b.parent] : model).addChild(nodes[b.name])
  }
  nodes[seat.parent].addChild(doc.createNode('seat').setTranslation(local(seat)))
  const accessor = (type: 'VEC3' | 'VEC4' | 'SCALAR' | 'MAT4', array: Float32Array | Uint8Array | Uint16Array | Uint32Array, normalized = false) =>
    doc.createAccessor().setType(type).setArray(array as Float32Array<ArrayBuffer>).setNormalized(normalized).setBuffer(buffer)

  const order = new Map(bones.map((b, i) => [b.name, i]))
  const convert = (source: Mesh, origin: Vector3, skinned: boolean) => {
    const out = doc.createMesh(skinned ? 'shantak' : 'eyes')
    for (const [name, [colour, roughness]] of Object.entries(MATERIALS)) {
      const faces = source.faces.filter(f => f.m === name)
      if (!faces.length) continue
      const ids = new Map<number, number>(), index: number[] = []
      for (const { v } of faces) for (const i of v) { if (!ids.has(i)) ids.set(i, ids.size); index.push(ids.get(i)!) }
      const used = [...ids.keys()].map(i => source.vertices[i])
      const primitive = doc.createPrimitive().setIndices(accessor('SCALAR', used.length < 65535 ? Uint16Array.from(index) : Uint32Array.from(index)))
        .setMaterial(doc.createMaterial(name).setBaseColorFactor([...colour, 1] as [number, number, number, number]).setMetallicFactor(0).setRoughnessFactor(roughness))
        .setAttribute('POSITION', accessor('VEC3', Float32Array.from(used.flatMap(v => v.p.clone().sub(origin).toArray()))))
        .setAttribute('NORMAL', accessor('VEC3', Float32Array.from(used.flatMap(v => v.n!.toArray()))))
        .setAttribute('COLOR_0', accessor('VEC4', Uint8Array.from(used.flatMap(v => [...v.c.toArray().map(x => Math.round(Math.min(1, x) * 255)), 255])), true))
      if (skinned) {
        const joints: number[] = [], share: number[] = []
        for (const v of used) {
          const w = four(v.w)
          const x = [0, 1, 2, 3].map(k => Math.round((w[k]?.[1] ?? 0) * 65535))
          x[0] = 65535 - x[1] - x[2] - x[3]
          share.push(...x)
          joints.push(...[0, 1, 2, 3].map(k => w[k] ? order.get(w[k][0])! : 0))
          if (w.some(([k]) => !order.has(k))) throw new Error('unknown bone ' + w)
        }
        primitive.setAttribute('JOINTS_0', accessor('VEC4', Uint8Array.from(joints))).setAttribute('WEIGHTS_0', accessor('VEC4', Uint16Array.from(share), true))
      }
      out.addPrimitive(primitive)
    }
    return out
  }

  const skin = doc.createSkin('shantak').setSkeleton(nodes[bones[0].name])
  bones.forEach(b => skin.addJoint(nodes[b.name]))
  skin.setInverseBindMatrices(accessor('MAT4', Float32Array.from(bones.flatMap(b => new Matrix4().compose(b.at, b.rest ?? new Quaternion(), new Vector3(1, 1, 1)).invert().toArray()))))
  model.addChild(doc.createNode('shantak_mesh').setMesh(convert(mesh, new Vector3(), true)).setSkin(skin))
  nodes.head.addChild(doc.createNode('eyes').setMesh(convert(eyes, at.head, false)))

  for (const clip of clips) {
    const animation = doc.createAnimation(clip.name), poses = Array.from({ length: clip.frames + 1 }, (_, i) => clip.pose(i % clip.frames / clip.frames))
    const time = accessor('SCALAR', Float32Array.from(poses, (_, i) => i / clip.frames * clip.seconds))
    const track = (bone: string, path: 'rotation' | 'translation' | 'scale', values: number[][], rest: number[]) => {
      const still = values.every(v => v.every((x, k) => Math.abs(x - values[0][k]) < 1e-5))
      if (still && values[0].every((x, k) => Math.abs(x - rest[k]) < 1e-5)) return
      const used = still ? [values[0]] : values
      const sampler = doc.createAnimationSampler().setInput(still ? accessor('SCALAR', new Float32Array([0])) : time)
        .setOutput(accessor(path === 'rotation' ? 'VEC4' : 'VEC3', Float32Array.from(used.flat()))).setInterpolation('LINEAR')
      animation.addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(nodes[bone]).setTargetPath(path).setSampler(sampler))
    }
    for (const b of bones) {
      let last = new Quaternion()
      const rest = local(b)
      track(b.name, 'rotation', poses.map(p => {
        const q = (p[b.name]?.turn ?? new Quaternion()).clone().multiply(b.rest ?? new Quaternion()).normalize()
        if (q.dot(last) < 0) q.set(-q.x, -q.y, -q.z, -q.w)
        return (last = q).toArray()
      }), (b.rest ?? new Quaternion()).toArray())
      track(b.name, 'translation', poses.map(p => (p[b.name]?.move ?? new Vector3()).toArray().map((x, k) => x + rest[k])), rest)
      track(b.name, 'scale', poses.map(p => (p[b.name]?.scale ?? new Vector3(1, 1, 1)).toArray()), [1, 1, 1])
    }
  }
  await new NodeIO().write(path, doc)
}
