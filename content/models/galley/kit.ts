// Geometry tools of both galleys: faces with crease normals, sweeps, turned work, tables, and the GLB with named nodes.
import { Document, NodeIO, type Material as GltfMaterial, type Mesh } from '@gltf-transform/core'
import { Matrix4, Quaternion, ShapeUtils, Vector2, Vector3 } from 'three'

export type V = readonly [number, number, number]
export type P = readonly [number, number]
export type Tint = number | V
export type Material = 'wood' | 'wood-dark' | 'paint-blue' | 'paint-ivory' | 'paint-red' | 'gold' | 'bronze' | 'rope'
  | 'cloth-sail' | 'cloth-emblem' | 'cloth-red' | 'glass' | 'tar'
interface Face { material: Material; points: V[]; tints: Tint[]; group: number; crease: number }
interface GridOptions { closed?: boolean; tint?: (row: number, column: number) => Tint; vertexTint?: (row: number, column: number) => Tint }

export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]
export const sub = (a: V, b: V): V => add(a, b, -1)
export const scale = (a: V, k: number): V => [a[0] * k, a[1] * k, a[2] * k]
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
export const unit = (a: V): V => scale(a, 1 / Math.hypot(...a))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const mix = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const smooth = (a: number, b: number, v: number) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }
/** n + 1 values from a to b. */
export const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n))
export const tau = Math.PI * 2

export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Smooth function through a table without overshoot (monotone cubic), constant beyond its ends. */
export function table(points: P[]) {
  const n = points.length, d = points.slice(1).map((p, i) => (p[1] - points[i][1]) / (p[0] - points[i][0]))
  const m = points.map((_, i) => !i ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]))
  return (x: number) => {
    if (x <= points[0][0]) return points[0][1]
    if (x >= points[n - 1][0]) return points[n - 1][1]
    let i = 0
    while (points[i + 1][0] < x) i++
    const h = points[i + 1][0] - points[i][0], t = (x - points[i][0]) / h, u = 1 - t
    return points[i][1] * u * u * (1 + 2 * t) + points[i + 1][1] * t * t * (3 - 2 * t) + h * (m[i] * t * u * u - m[i + 1] * t * t * u)
  }
}

/** Catmull-Rom curve through points, n pieces per span. */
export function curve<T extends readonly number[]>(points: T[], n: number): T[] {
  const at = (i: number) => points[clamp(i, 0, points.length - 1)], out: T[] = []
  for (let i = 0; i + 1 < points.length; i++) for (const t of steps(0, 1, n).slice(i ? 1 : 0)) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    out.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)) as unknown as T)
  }
  return out
}

let groups = 0

export class Shape {
  faces: Face[] = []
  crease = 40

  triangle(material: Material, points: V[], tints: Tint[] = [1, 1, 1], group = ++groups) {
    const normal = cross(sub(points[1], points[0]), sub(points[2], points[0]))
    if (Math.hypot(...normal) > 1e-7) this.faces.push({ material, points, tints, group, crease: this.crease })
    return this
  }

  /** Convex face, counter-clockwise seen from outside. */
  face(material: Material, points: V[], tint: Tint = 1) {
    const group = ++groups
    for (let i = 2; i < points.length; i++) this.triangle(material, [points[0], points[i - 1], points[i]], [tint, tint, tint], group)
    return this
  }

  /** Rows run upwards, columns to the right, seen from outside. */
  grid(material: Material | ((row: number, column: number) => Material | null), rows: V[][], { closed, tint, vertexTint }: GridOptions = {}) {
    const group = ++groups, width = rows[0].length, distance = (a: V, b: V) => Math.hypot(...sub(a, b))
    for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i + (closed ? 0 : 1) < width; i++) {
      const m = typeof material === 'function' ? material(j, i) : material
      if (!m) continue
      const k = (i + 1) % width, [a, b, c, d] = [rows[j][i], rows[j][k], rows[j + 1][k], rows[j + 1][i]]
      const [p, q, r, s] = vertexTint ? [vertexTint(j, i), vertexTint(j, k), vertexTint(j + 1, k), vertexTint(j + 1, i)] : Array<Tint>(4).fill(tint?.(j, i) ?? 1)
      if (distance(a, c) <= distance(b, d) + 1e-6) this.triangle(m, [a, b, c], [p, q, r], group).triangle(m, [a, c, d], [p, r, s], group)
      else this.triangle(m, [a, b, d], [p, q, s], group).triangle(m, [b, c, d], [q, r, s], group)
    }
    return this
  }

  /** Flat face of any outline in the plane, seen from +z, then placed; `flip` for a mirroring placement. */
  plate(material: Material, outline: P[], place: (p: P) => V, tint: Tint = 1, flip = false) {
    const group = ++groups
    for (const t of ShapeUtils.triangulateShape(outline.map(p => new Vector2(...p)), [])) {
      const [a, b, c] = t.map(i => outline[i]), up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0
      this.triangle(material, (up !== flip ? [a, b, c] : [a, c, b]).map(place), [tint, tint, tint], group)
    }
    return this
  }

  map(fn: (p: V) => V, mirrored = false) {
    const out = new Shape()
    out.faces = this.faces.map(f => {
      const points = f.points.map(fn)
      return { ...f, points: mirrored ? points.reverse() : points, tints: mirrored ? [...f.tints].reverse() : f.tints }
    })
    return out
  }

  add(...others: Shape[]) {
    for (const o of others) for (const f of o.faces) this.faces.push(f)
    return this
  }

  place(matrix: Matrix4) {
    const v = new Vector3()
    return this.map(p => v.set(...p).applyMatrix4(matrix).toArray() as V, matrix.determinant() < 0)
  }
}

export const mirror = (shape: Shape) => shape.map(([x, y, z]) => [-x, y, z], true)
export const both = (shape: Shape) => new Shape().add(shape, mirror(shape))
export const move = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z)
/** Matrix that carries +y to the given direction and the origin to a point. */
export const along = (at: V, direction: V, size = 1) =>
  new Matrix4().compose(new Vector3(...at), new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(...unit(direction))), new Vector3(size, size, size))

/** Profile [radius, height] turned round the y axis, drawn upwards. */
export function lathe(material: Material | ((row: number) => Material), profile: P[], segments: number, tint: (row: number) => Tint = () => 1, from = 0, crease = 40) {
  const shape = Object.assign(new Shape(), { crease })
  const rows = profile.map(([r, y]) => Array.from({ length: segments }, (_, i): V => { const a = from + i / segments * tau; return [r * Math.cos(a), y, -r * Math.sin(a)] }))
  return shape.grid(typeof material === 'function' ? material : () => material, rows, { closed: true, tint })
}

/** Section [across, up] swept along a path; `side` gives the across direction. Closed sections run clockwise seen in the direction of travel. */
export function sweep(material: Material | ((row: number, column: number) => Material | null), path: V[], section: (i: number) => P[], side: (i: number, tangent: V) => V,
  { crease = 40, closed = true, caps = true, tint, vertexTint }: { crease?: number; closed?: boolean; caps?: boolean; tint?: GridOptions['tint']; vertexTint?: GridOptions['vertexTint'] } = {}) {
  const shape = Object.assign(new Shape(), { crease }), n = path.length - 1
  const rows = path.map((p, i) => {
    const t = unit(sub(path[Math.min(n, i + 1)], path[Math.max(0, i - 1)])), s = side(i, t), across = unit(sub(s, scale(t, dot(s, t)))), up = cross(t, across)
    return section(i).map(([x, y]) => add(add(p, across, x), up, y))
  })
  shape.grid(material, rows, { closed, tint, vertexTint })
  if (caps && closed) {
    const m = (row: number) => (typeof material === 'function' ? material(row, 0) : material) ?? 'wood'
    shape.face(m(0), [...rows[0]].reverse(), tint?.(0, 0) ?? 1).face(m(n - 1), rows[n], tint?.(n - 1, 0) ?? 1)
  }
  return shape
}

export const circle = (n: number, r = 1, q = r, from = 0): P[] => Array.from({ length: n }, (_, i) => [r * Math.cos(from + i / n * tau), q * Math.sin(from + i / n * tau)])

/** Round bar along a path. */
export function bar(material: Material, path: V[], radius: number | ((i: number) => number), segments = 6, tint: Tint = 1, caps = true) {
  const direct = unit(sub(path[path.length - 1], path[0])), reference: V = Math.abs(direct[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]
  return sweep(material, path, i => circle(segments, typeof radius === 'number' ? radius : radius(i)), (_, t) => cross(reference, t), { crease: 60, tint: () => tint, caps })
}

/** Rope between two points with a little sag. */
export function rope(a: V, b: V, sag = 0, n = 4, radius = 0.022, segments = 4) {
  return bar('rope', steps(0, 1, sag ? n : 1).map((t): V => { const p = mix(a, b, t); return [p[0], p[1] - sag * 4 * t * (1 - t), p[2]] }), radius, segments, 1, false)
}

export function box(material: Material, [x0, y0, z0]: V, [x1, y1, z1]: V, { open = '', tint = 1 as Tint } = {}) {
  const shape = new Shape(), sides: Record<string, V[]> = {
    f: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], b: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
    r: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], l: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
    t: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], d: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
  }
  for (const [name, points] of Object.entries(sides)) if (!open.includes(name)) shape.face(material, points, tint)
  return shape
}

/** Ball or egg. */
export const ball = (material: Material, r: number, h = r, segments = 10, rows = 5) =>
  lathe(material, steps(-90, 90, rows).map((a): P => [r * Math.cos(a / 360 * tau), h * Math.sin(a / 360 * tau)]), segments, () => 1, 0, 80)

/** Smooth across a corner where the faces of one surface meet at less than the crease angle. */
function normals(shape: Shape) {
  const facts = shape.faces.map(({ points: [a, b, c] }) => unit(cross(sub(b, a), sub(c, a))))
  const key = (p: V) => p.map(v => Math.round(v * 2e4)).join(), around = new Map<string, { face: number; weight: number }[]>()
  shape.faces.forEach((f, face) => f.points.forEach((p, i) => {
    const u = sub(f.points[(i + 1) % 3], p), v = sub(f.points[(i + 2) % 3], p)
    const weight = Math.acos(clamp(dot(u, v) / Math.hypot(...u) / Math.hypot(...v), -1, 1)), k = f.group + ':' + key(p)
    if (!around.has(k)) around.set(k, [])
    around.get(k)!.push({ face, weight })
  }))
  return (face: number, i: number): V => {
    const f = shape.faces[face], own = facts[face], limit = Math.cos(f.crease / 360 * tau)
    let sum: V = [0, 0, 0]
    for (const { face: other, weight } of around.get(f.group + ':' + key(f.points[i]))!) if (dot(facts[other], own) >= limit) sum = add(sum, facts[other], weight)
    return unit(sum)
  }
}

export type Look = Partial<Record<Material, { colour: string; metalness: number; roughness: number; double?: boolean }>>

/** Named nodes with their meshes, empties, and the count of what they draw. */
export class Model {
  private document = new Document()
  private buffer = this.document.createBuffer()
  private root
  private materials = new Map<Material, GltfMaterial>()
  private meshes = new Map<Shape, Mesh>()
  private counts: [string, number][] = []

  constructor(name: string, look: Look) {
    this.root = this.document.createNode(name)
    this.document.createScene(name).addChild(this.root)
    const linear = (v: number) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    for (const [material, { colour, metalness, roughness, double = false }] of Object.entries(look)) {
      const [r, g, b] = [1, 3, 5].map(i => linear(parseInt(colour.slice(i, i + 2), 16) / 255))
      this.materials.set(material as Material, this.document.createMaterial(material).setBaseColorFactor([r, g, b, 1]).setMetallicFactor(metalness).setRoughnessFactor(roughness).setDoubleSided(double))
    }
  }

  private mesh(name: string, shape: Shape, plain: boolean, double: boolean) {
    const mesh = this.document.createMesh(name), normal = normals(shape)
    for (const material of new Set(shape.faces.map(f => f.material))) {
      const index: number[] = [], position: number[] = [], normalOf: number[] = [], colour: number[] = [], seen = new Map<string, number>()
      shape.faces.forEach((f, face) => {
        if (f.material !== material) return
        f.points.forEach((p, i) => {
          const n = normal(face, i), t = f.tints[i], c = (typeof t === 'number' ? [t, t, t] : t).map(v => Math.round(clamp(v) * 255))
          const k = [...p.map(v => Math.round(v * 2e4)), ...n.map(v => Math.round(v * 500)), ...c].join()
          if (!seen.has(k)) { seen.set(k, seen.size); position.push(...p); normalOf.push(...n); colour.push(...c, 255) }
          index.push(seen.get(k)!)
        })
      })
      const attribute = (type: 'VEC3' | 'VEC4' | 'SCALAR', array: Float32Array | Uint8Array | Uint16Array | Uint32Array) =>
        this.document.createAccessor().setType(type).setArray(array as Float32Array<ArrayBuffer>).setBuffer(this.buffer)
      const primitive = this.document.createPrimitive()
        .setIndices(attribute('SCALAR', seen.size < 65536 ? new Uint16Array(index) : new Uint32Array(index)))
        .setAttribute('POSITION', attribute('VEC3', new Float32Array(position))).setAttribute('NORMAL', attribute('VEC3', new Float32Array(normalOf)))
      if (!plain) {
        const known = this.materials.get(material)
        if (!known) throw new Error('no look for ' + material)
        // Gold leaf on a sail is seen from behind too; it keeps the name of the material.
        primitive.setMaterial(double && !known.getDoubleSided() ? known.clone().setDoubleSided(true) : known).setAttribute('COLOR_0', attribute('VEC4', new Uint8Array(colour)).setNormalized(true))
      }
      mesh.addPrimitive(primitive)
    }
    return mesh
  }

  /** The same Shape object placed twice shares its mesh. `plain` leaves out material and colour. */
  node(name: string, shape: Shape, at: V = [0, 0, 0], { plain = false, double = false, turn = new Quaternion() } = {}) {
    if (!this.meshes.has(shape)) this.meshes.set(shape, this.mesh(name, shape, plain, double))
    this.root.addChild(this.document.createNode(name).setMesh(this.meshes.get(shape)!).setTranslation([...at]).setRotation(turn.toArray()))
    if (!plain) this.counts.push([name.replace(/-\d+$/, ''), shape.faces.length])
    return this
  }

  /** Empty whose +z looks along the given direction in plan. */
  empty(name: string, at: V, [x, z]: P = [0, 1]) {
    const q = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.atan2(x, z))
    this.root.addChild(this.document.createNode(name).setTranslation([...at]).setRotation(q.toArray()))
    return this
  }

  /** `lift` raises the whole model, for pictures over a floor. */
  async save(file: string, report = false, lift = 0) {
    this.root.setTranslation([0, lift, 0])
    await new NodeIO().write(file, this.document)
    if (!report) return
    const sums = new Map<string, number>()
    for (const [name, n] of this.counts) sums.set(name, (sums.get(name) ?? 0) + n)
    console.log([...sums].map(([name, n]) => `${name} ${n}`).join(', '), '| total', this.counts.reduce((s, [, n]) => s + n, 0))
  }
}
