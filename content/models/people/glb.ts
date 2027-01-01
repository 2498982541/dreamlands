// Writes skinned people and their clips, or plain statues, as one binary glTF.
import { Document, NodeIO, type Accessor, type Material, type Node } from '@gltf-transform/core'
import { Matrix4, Quaternion, Vector3 } from 'three'
import { bones, carry, origin, parents, type Bone, type Frames } from './figure.ts'
import type { Surface } from './grid.ts'
import type { Skin, Weights } from './skin.ts'

/** A skeleton other than that of the people. */
export interface Rig { bones: string[]; parents: Record<string, string | null> }
export interface Part { material: string; surface: Surface; /** 0..1 per vertex, r g b */ colour?: (x: number, y: number, z: number, n: number[]) => readonly number[]; skin?: Skin }
export interface Person { name: string; parts: Part[]; palette: Record<string, readonly number[]>; bind: Frames; clips: { name: string; seconds: number; poses: Frames[]; extras?: Record<string, unknown> }[]; at?: number[]; rig?: Rig; /** Applied to everything, to look another way. */ turn?: Matrix4; extras?: Record<string, unknown> }

/** The four strongest bones; subtracting the fifth keeps weights continuous from vertex to vertex. */
export function four(w: Weights) {
  const all = Object.entries(w).filter(([, x]) => x > 1e-4).sort((a, b) => b[1] - a[1]), fifth = all[4]?.[1] ?? 0
  const kept = all.slice(0, 4).map(([k, x]) => [k as Bone, x - fifth] as const), sum = kept.reduce((s, [, x]) => s + x, 0)
  return kept.map(([k, x]) => [k, x / sum] as const)
}

export class Writer {
  doc = new Document(); buffer = this.doc.createBuffer(); scene = this.doc.createScene()
  private animations = new Map<string, ReturnType<Document['createAnimation']>>()
  accessor(type: 'VEC3' | 'VEC4' | 'SCALAR' | 'MAT4', array: Float32Array | Uint8Array | Uint16Array | Uint32Array, normalized = false): Accessor {
    return this.doc.createAccessor().setType(type).setArray(array as Float32Array<ArrayBuffer>).setNormalized(normalized).setBuffer(this.buffer)
  }
  material(name: string, colour: readonly number[], metallic = 0, roughness = 0.8) {
    return this.doc.createMaterial(name).setBaseColorFactor([colour[0], colour[1], colour[2], 1]).setMetallicFactor(metallic).setRoughnessFactor(roughness)
  }
  mesh(name: string, parts: Part[], material: (name: string) => Material, skinned: boolean, order: string[] = bones, turn?: Matrix4) {
    const mesh = this.doc.createMesh(name)
    for (const kind of new Set(parts.map(p => p.material))) {
      const position: number[] = [], normal: number[] = [], colour: number[] = [], index: number[] = [], joints: number[] = [], share: number[] = []
      for (const part of parts) if (part.material === kind) {
        const start = position.length / 3, { surface: s } = part
        index.push(...s.index.map(i => i + start))
        for (let i = 0; i < s.position.length; i += 3) {
          const [x, y, z] = s.position.slice(i, i + 3), n = s.normal.slice(i, i + 3)
          if (turn) { position.push(...new Vector3(x, y, z).applyMatrix4(turn).toArray()); normal.push(...new Vector3(...n).transformDirection(turn).toArray()) } else { position.push(x, y, z); normal.push(...n) }
          colour.push(...(part.colour?.(x, y, z, n) ?? [1, 1, 1]).map(c => Math.round(Math.min(1, Math.max(0, c)) * 255)), 255)
          if (!skinned) continue
          const w = four(part.skin!(x, y, z)), v = [0, 1, 2, 3].map(k => Math.round((w[k]?.[1] ?? 0) * 255))
          v[0] = 255 - v[1] - v[2] - v[3]
          share.push(...v); joints.push(...[0, 1, 2, 3].map(k => w[k] && v[k] ? order.indexOf(w[k][0]) : 0))
        }
      }
      const primitive = this.doc.createPrimitive().setIndices(this.accessor('SCALAR', position.length / 3 < 65535 ? Uint16Array.from(index) : Uint32Array.from(index))).setMaterial(material(kind))
        .setAttribute('POSITION', this.accessor('VEC3', Float32Array.from(position))).setAttribute('NORMAL', this.accessor('VEC3', Float32Array.from(normal)))
        .setAttribute('COLOR_0', this.accessor('VEC4', Uint8Array.from(colour), true))
      if (skinned) primitive.setAttribute('JOINTS_0', this.accessor('VEC4', Uint8Array.from(joints))).setAttribute('WEIGHTS_0', this.accessor('VEC4', Uint8Array.from(share), true))
      mesh.addPrimitive(primitive)
    }
    return mesh
  }

  /** Node `<name>` is the skinned mesh; `<name>-rig` holds it and its bones. Bones rest unturned. */
  person({ name, parts, palette, bind: still, clips, at = [0, 0, 0], rig, turn, extras }: Person) {
    const look = (f: Frames) => turn ? Object.fromEntries(Object.entries(f).map(([k, m]) => [k, turn.clone().multiply(m)])) as Frames : f
    const bind = look(still), order = (rig?.bones ?? bones) as Bone[], above = (rig?.parents ?? parents) as Record<Bone, Bone | null>, { doc } = this, group = doc.createNode(name + '-rig').setTranslation(at as [number, number, number]), nodes = {} as Record<Bone, Node>, rest = {} as Record<Bone, Vector3>
    this.scene.addChild(group)
    const local = (f: Frames, bone: Bone) => {
      const own = carry(bind[bone], f[bone]), parent = above[bone]
      if (!parent) return own
      const up = carry(bind[parent], f[parent]), back = up.turn.clone().invert()
      return { at: own.at.sub(up.at).applyQuaternion(back), turn: back.multiply(own.turn) }
    }
    for (const bone of order) {
      nodes[bone] = doc.createNode(bone).setTranslation((rest[bone] = local(bind, bone).at).toArray())
      const parent = above[bone]
      ;(parent ? nodes[parent] : group).addChild(nodes[bone])
    }
    const skin = doc.createSkin(name).setInverseBindMatrices(this.accessor('MAT4', Float32Array.from(order.flatMap(b => new Matrix4().makeTranslation(origin(bind[b]).negate()).toArray()))))
    order.forEach(b => skin.addJoint(nodes[b]))
    const own = new Map<string, Material>()
    const material = (m: string) => { const shiny = m === 'gold' || m === 'metal'; if (!own.has(m)) own.set(m, this.material(m, palette[m], shiny ? 0.6 : 0, shiny ? 0.35 : 0.85)); return own.get(m)! }
    group.addChild(doc.createNode(name).setMesh(this.mesh(name, parts, material, true, order, turn)).setSkin(skin).setExtras(extras ?? {}))
    for (const { name: clip, seconds, poses: faced, extras: own } of clips) {
      const poses = faced.map(look)
      if (!this.animations.has(clip)) this.animations.set(clip, doc.createAnimation(clip))
      const animation = this.animations.get(clip)!.setExtras(own ?? {}), times = this.accessor('SCALAR', Float32Array.from(poses, (_, i) => i / (poses.length - 1) * seconds)), once = this.accessor('SCALAR', new Float32Array([0]))
      const track = (bone: Bone, path: 'rotation' | 'translation', values: number[][], still: number[]) => {
        const fixed = values.every(v => v.every((x, k) => Math.abs(x - values[0][k]) < 1e-5))
        if (fixed && values[0].every((x, k) => Math.abs(x - still[k]) < 1e-5)) return
        const sampler = doc.createAnimationSampler().setInput(fixed ? once : times).setInterpolation('LINEAR')
          .setOutput(this.accessor(path === 'rotation' ? 'VEC4' : 'VEC3', Float32Array.from((fixed ? [values[0]] : values).flat())))
        animation.addSampler(sampler).addChannel(doc.createAnimationChannel().setTargetNode(nodes[bone]).setTargetPath(path).setSampler(sampler))
      }
      for (const bone of order) {
        let last = new Quaternion()
        const now = poses.map(f => local(f, bone))
        track(bone, 'rotation', now.map(({ turn: q }) => { if (q.dot(last) < 0) q.set(-q.x, -q.y, -q.z, -q.w); return (last = q).toArray() }), [0, 0, 0, 1])
        track(bone, 'translation', now.map(x => x.at.toArray()), rest[bone].toArray())
      }
    }
  }
  write(path: string) { return new NodeIO().write(path, this.doc) }
}
