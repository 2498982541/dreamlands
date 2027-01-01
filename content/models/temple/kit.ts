// Geometry tools: faces with crease normals, mouldings drawn as profiles, ashlar, GLB with shared meshes.
import { writeFileSync } from 'node:fs'
import { Document, NodeIO, type Material as GltfMaterial, type Mesh } from '@gltf-transform/core'
import { Matrix4, ShapeUtils, Vector2, Vector3 } from 'three'

export type V = readonly [number, number, number]
export type P = readonly [number, number]
export type Material = 'marble' | 'marble-shade' | 'turquoise' | 'tile' | 'gold' | 'bronze' | 'floor'
export type Tint = number | V
interface Face { material: Material; points: V[]; tints: Tint[]; group: number; crease: number }
interface GridOptions { closed?: boolean; tint?: (row: number, column: number) => Tint; vertexTint?: (row: number, column: number) => Tint }

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const distance = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const mix = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
/** n + 1 values from a to b. */
export const steps = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n))
export const degrees = Math.PI / 180

export function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Tile tones: neighbours alternate, each a little off, so that the courses read without modelled joints. */
export const checker = (next: () => number) => (row: number, column: number) => 0.79 + 0.1 * ((row + column) % 2) + 0.11 * next()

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
    if (points.length === 4) return this.grid(material, [[points[0], points[1]], [points[3], points[2]]], { tint: () => tint })
    for (let i = 2; i < points.length; i++) this.triangle(material, [points[0], points[i - 1], points[i]], [tint, tint, tint], group)
    return this
  }

  /** Rows run upwards, columns to the right, seen from outside. */
  grid(material: Material | ((row: number, column: number) => Material | null), rows: V[][], { closed, tint, vertexTint }: GridOptions = {}) {
    const group = ++groups, width = rows[0].length
    for (let j = 0; j + 1 < rows.length; j++) {
      for (let i = 0; i + (closed ? 0 : 1) < width; i++) {
        const m = typeof material === 'function' ? material(j, i) : material
        if (!m) continue
        const k = (i + 1) % width, [a, b, c, d] = [rows[j][i], rows[j][k], rows[j + 1][k], rows[j + 1][i]]
        const [p, q, r, s] = vertexTint ? [vertexTint(j, i), vertexTint(j, k), vertexTint(j + 1, k), vertexTint(j + 1, i)] : Array<Tint>(4).fill(tint?.(j, i) ?? 1)
        if (distance(a, c) <= distance(b, d) + 1e-6) this.triangle(m, [a, b, c], [p, q, r], group).triangle(m, [a, c, d], [p, r, s], group)
        else this.triangle(m, [a, b, d], [p, q, s], group).triangle(m, [b, c, d], [q, r, s], group)
      }
    }
    return this
  }

  /** Flat face of any outline in the plane z = 0, seen from +z, then placed without mirroring. */
  plate(material: Material, outline: P[], place: (p: P) => V, tint: Tint = 1) {
    const group = ++groups
    for (const t of ShapeUtils.triangulateShape(outline.map(p => new Vector2(...p)), [])) {
      const [a, b, c] = t.map(i => outline[i]), up = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0
      this.triangle(material, (up ? [a, b, c] : [a, c, b]).map(place), [tint, tint, tint], group)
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

  add(other: Shape, matrix?: Matrix4) {
    const v = new Vector3()
    const placed = matrix ? other.map(p => v.set(...p).applyMatrix4(matrix).toArray() as V, matrix.determinant() < 0) : other
    for (const f of placed.faces) this.faces.push(f)
    return this
  }
}

/** Section of a moulding: x is the projection, y the height; drawn upwards, the visible side on the right. */
export class Profile {
  points: P[]
  materials: (Material | null)[] = []
  constructor(x: number, y: number) { this.points = [[x, y]] }
  private get last() { return this.points[this.points.length - 1] }
  line(material: Material | null, ...points: P[]) {
    for (const p of points) { this.points.push(p); this.materials.push(material) }
    return this
  }
  /** Quarter ellipse leaving outwards: ovolo when it rises and widens. */
  ovolo(material: Material, x: number, y: number, n = 3) {
    const [a, b] = this.last
    return this.line(material, ...steps(0, 90, n).slice(1).map((d): P => [a + (x - a) * Math.sin(d * degrees), b + (y - b) * (1 - Math.cos(d * degrees))]))
  }
  /** Quarter ellipse leaving upwards: cavetto when it rises and widens. */
  cavetto(material: Material, x: number, y: number, n = 3) {
    const [a, b] = this.last
    return this.line(material, ...steps(0, 90, n).slice(1).map((d): P => [a + (x - a) * (1 - Math.cos(d * degrees)), b + (y - b) * Math.sin(d * degrees)]))
  }
  /** Cyma recta: hollow below, round above. */
  cyma(material: Material, x: number, y: number, n = 2) {
    const [a, b] = this.last
    return this.cavetto(material, (a + x) / 2, (b + y) / 2, n).ovolo(material, x, y, n)
  }
  /** Half round to height y (torus, bead). */
  roll(material: Material, y: number, projection: number, n = 5) {
    const [a, b] = this.last
    return this.line(material, ...steps(0, 180, n).slice(1).map((d): P => [a + projection * Math.sin(d * degrees), (b + y) / 2 - (y - b) / 2 * Math.cos(d * degrees)]))
  }
}

/** Moulding along a plan path (x, z) with mitred corners; its outside lies on the right of the walking direction. */
export function run(shape: Shape, profile: Profile, path: P[], { closed = false, tint }: { closed?: boolean; tint?: GridOptions['tint'] } = {}) {
  const n = path.length
  const outward = path.map((_, i) => {
    const side = (k: number): P => { const [a, b] = [path[k % n], path[(k + 1) % n]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l] }
    const p = side(closed || i ? i - 1 + n : 0), q = side(closed || i < n - 1 ? i : n - 2), k = 1 + p[0] * q[0] + p[1] * q[1]
    return [(p[0] + q[0]) / k, (p[1] + q[1]) / k]
  })
  const rows = profile.points.map(([x, y]) => path.map((p, i): V => [p[0] + outward[i][0] * x, y, p[1] + outward[i][1] * x]))
  return shape.grid(j => profile.materials[j], rows, { closed, tint })
}

/** Base moulding of the outer walls between two heights. */
export const wallBase = (bottom: number, top: number) => new Profile(0.13, bottom).line('marble', [0.13, bottom + 0.26]).cavetto('marble', 0.02, top - 0.04, 2).line('marble', [0.02, top], [0, top])

/** Moulding along a path (x, y) in an upright plane that faces +z; the profile's height becomes depth z. */
export function trim(shape: Shape, profile: Profile, path: P[], options: { tint?: GridOptions['tint'] } = {}) {
  return shape.add(run(Object.assign(new Shape(), { crease: shape.crease }), profile, path.map(([x, y]): P => [x, -y]), options), new Matrix4().makeRotationX(Math.PI / 2))
}

/** Profile turned round the y axis. */
export function lathe(shape: Shape, profile: Profile, segments: number, options: GridOptions = {}, from = 0) {
  const rows = profile.points.map(([r, y]) => Array.from({ length: segments }, (_, i): V => {
    const a = from + i / segments * Math.PI * 2
    return [r * Math.cos(a), y, -r * Math.sin(a)]
  }))
  return shape.grid(j => profile.materials[j], rows, { ...options, closed: true })
}

/** Points of an arch from its right foot over the crown to its left foot; `foot` adds straight legs down to that height. */
export function arch(radius: number, centre: number, n: number, { rise = radius, foot, from = 0 }: { rise?: number; foot?: number; from?: number } = {}): P[] {
  const curve = steps(from, 180 - from, n).map((d): P => [radius * Math.cos(d * degrees), centre + rise * Math.sin(d * degrees)])
  return foot === undefined ? curve : [[curve[0][0], foot], ...curve, [curve[n][0], foot]]
}

/** Wall of blocks in the plane z = 0, facing +z: chamfered joints between blocks, flush at the outer edges; `ends` mitres the joints there. */
export function ashlar(shape: Shape, x: P, courses: number[], joints: (course: number) => number[], tint: () => Tint, place: (p: V) => V = p => p, ends: P = [0, 0]) {
  const half = 0.018, depth = -0.022, lap = 0.004 // blocks overlap in the depth of the joint, so no light shows where joints meet
  courses.slice(1).forEach((top, j) => {
    const bottom = courses[j], cuts = [x[0], ...joints(j).filter(c => c > x[0] + 0.05 && c < x[1] - 0.05), x[1]]
    cuts.slice(1).forEach((right, i) => {
      const left = cuts[i], shade = tint()
      const inset = [i ? half : 0, j ? half : 0, i + 2 < cuts.length ? half : 0, j + 2 < courses.length ? half : 0]
      const [l0, l1, l2, l3] = inset.map(v => v ? lap : 0), outer: P[] = [[left - l0, bottom - l1], [right + l2, bottom - l1], [right + l2, top + l3], [left - l0, top + l3]]
      const inner: P[] = [[left + inset[0], bottom + inset[1]], [right - inset[2], bottom + inset[1]], [right - inset[2], top - inset[3]], [left + inset[0], top - inset[3]]]
      const deep = (k: number) => [inset[1], inset[2], inset[3], inset[0]][k] ? depth : 0
      const corner = (k: number) => Math.min(deep(k), deep((k + 3) % 4))
      if (!i) for (const k of [0, 3]) outer[k] = [left - ends[0] * corner(k), outer[k][1]]
      if (i + 2 === cuts.length) for (const k of [1, 2]) outer[k] = [right - ends[1] * corner(k), outer[k][1]]
      shape.face('marble', inner.map(([a, b]) => place([a, b, 0])), shade)
      for (let k = 0; k < 4; k++) if (deep(k)) {
        const l = (k + 1) % 4
        shape.face('marble', [place([...outer[k], corner(k)]), place([...outer[l], corner(l)]), place([...inner[l], 0]), place([...inner[k], 0])], shade)
      }
    })
  })
  return shape
}

/** Ashlar walls over a plan path, their faces on the right of its direction; joints are mitred where the path turns. */
export function wall(shape: Shape, path: P[], courses: number[], joints: (course: number, length: number) => number[], tint: () => Tint) {
  const lines = path.slice(1).map((b, i) => { const a = path[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, l, dx: (b[0] - a[0]) / l, dz: (b[1] - a[1]) / l } })
  /** +1 where line i turns towards its outside into the next, -1 where it turns away. */
  const bend = (i: number) => lines[i] && lines[i + 1] ? Math.sign(lines[i].dx * lines[i + 1].dz - lines[i].dz * lines[i + 1].dx) : 0
  lines.forEach(({ a, l, dx, dz }, i) =>
    ashlar(shape, [0, l], courses, c => joints(c, l), tint, ([x, y, z]) => [a[0] + dx * x - dz * z, y, a[1] + dz * x + dx * z], [-bend(i - 1), bend(i)]))
  return shape
}

/** Tile field between two heights whose half width changes with the height, in the plane z facing +z. */
export function tiles(shape: Shape, heights: number[], half: (y: number) => number, size: number, z: number, tint: (row: number, column: number) => Tint) {
  heights.slice(1).forEach((top, j) => {
    const n = Math.max(1, Math.floor(half(top) / size - 0.35)), shift = j % 2 ? 0 : 0.5
    const row = (y: number) => [-half(y), ...Array.from({ length: 2 * n - (shift ? 0 : 1) }, (_, i) => (i - n + (shift || 1)) * size).filter(x => Math.abs(x) < half(top) - size * 0.3), half(y)].map((x): V => [x, y, z])
    shape.grid('tile', [row(heights[j] - (j ? 0.004 : 0)), row(top)], { tint: (_, i) => tint(j, i) })
  })
  return shape
}

/** Horizontal paving: nx × nz slabs with flush joints of a darker stone. */
export function flags(shape: Shape, material: Material, [x0, x1]: P, [z0, z1]: P, nx: number, nz: number, y: number, tint: () => Tint, joint = 0.025) {
  const cuts = (a: number, b: number, n: number) => steps(a, b, n).flatMap((v, i) => [...(i ? [v - (i < n ? joint : 0)] : []), ...(i < n ? [v + (i ? joint : 0)] : [])])
  const xs = cuts(x0, x1, nx), zs = cuts(z0, z1, nz).reverse()
  return shape.grid((j, i) => i % 2 || j % 2 ? 'marble-shade' : material, zs.map(z => xs.map((x): V => [x, y, z])), { tint: (j, i) => i % 2 || j % 2 ? 0.8 : tint() })
}

/** Sunk panel in the four-sided cell a b c d (counter-clockwise seen from the visible side); frame and depth in metres. */
export function coffer(shape: Shape, cell: V[], frame: number, depth: number, [border, panel]: [Material, Material] = ['marble', 'marble'], tint = 1, stud = 0) {
  const [a, b, , d] = cell.map(p => new Vector3(...p)), normal = b.clone().sub(a).cross(d.clone().sub(a)).normalize()
  const middle = cell.reduce((s, p) => s.add(new Vector3(...p)), new Vector3()).divideScalar(4)
  const loop = (inset: number, sink: number) => cell.map((p): V => {
    const v = new Vector3(...p), l = v.distanceTo(middle)
    return v.lerp(middle, inset * Math.SQRT2 / l).addScaledVector(normal, -sink).toArray() as V
  })
  shape.grid(border, [cell as V[], loop(frame, 0), loop(frame, depth * 0.55), loop(frame * 1.6, depth * 0.55), loop(frame * 1.7, depth)], { closed: true, tint: j => (j ? 0.9 : 1) * tint })
  shape.face(panel, loop(frame * 1.7, depth), tint * 0.95)
  if (stud) {
    const u = b.clone().sub(a).normalize(), v = normal.clone().cross(u), ground = middle.clone().addScaledVector(normal, -depth)
    const ring = (r: number, h: number) => Array.from({ length: 8 }, (_, i): V => ground.clone().addScaledVector(u, r * Math.cos(i * Math.PI / 4)).addScaledVector(v, r * Math.sin(i * Math.PI / 4)).addScaledVector(normal, h).toArray() as V)
    shape.grid('gold', [ring(stud, 0), ring(stud * 0.62, stud * 0.42), ring(0, stud * 0.55)], { closed: true })
  }
  return shape
}

export const mirrored = (shape: Shape) => shape.map(([x, y, z]) => [-x, y, z], true)

export function box(shape: Shape, material: Material, [x0, y0, z0]: V, [x1, y1, z1]: V, { open = '', tint = 1 }: { open?: string; tint?: Tint } = {}) {
  const sides: Record<string, V[]> = {
    f: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], b: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
    r: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], l: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
    t: [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], d: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
  }
  for (const [name, points] of Object.entries(sides)) if (!open.includes(name)) shape.face(material, points, tint)
  return shape
}

export const turn = (y: number, x = 0, up = 0, z = 0) => new Matrix4().makeRotationY(y).setPosition(x, up, z)
export const move = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z)

/** Smooth across a corner where the faces of one surface meet at less than the crease angle. */
function vertices(shape: Shape) {
  const facts = shape.faces.map(({ points: [a, b, c] }) => {
    const n = cross(sub(b, a), sub(c, a)), l = Math.hypot(...n)
    return { normal: [n[0] / l, n[1] / l, n[2] / l] as V }
  })
  const key = (p: V) => p.map(v => Math.round(v * 2e4)).join()
  const around = new Map<string, { face: number; weight: number }[]>()
  shape.faces.forEach((f, face) => f.points.forEach((p, i) => {
    const u = sub(f.points[(i + 1) % 3], p), v = sub(f.points[(i + 2) % 3], p)
    const weight = Math.acos(Math.min(1, Math.max(-1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v))))
    const k = f.group + ':' + key(p)
    if (!around.has(k)) around.set(k, [])
    around.get(k)!.push({ face, weight })
  }))
  return (face: number, i: number): V => {
    const f = shape.faces[face], own = facts[face].normal, limit = Math.cos(f.crease * degrees), sum = [0, 0, 0]
    for (const { face: other, weight } of around.get(f.group + ':' + key(f.points[i]))!) {
      const n = facts[other].normal
      if (n[0] * own[0] + n[1] * own[1] + n[2] * own[2] >= limit) for (let k = 0; k < 3; k++) sum[k] += n[k] * weight
    }
    const l = Math.hypot(...sum)
    return [sum[0] / l, sum[1] / l, sum[2] / l]
  }
}

export type Look = Record<Material, { colour: string; metalness: number; roughness: number }>

/** Collects named meshes and the nodes that use them. */
export class Building {
  private document = new Document()
  private buffer = this.document.createBuffer()
  private scene = this.document.createScene('temple')
  private root = this.document.createNode('temple')
  private materials = new Map<Material, GltfMaterial>()
  private meshes = new Map<string, Mesh>()
  private counts = new Map<string, { stored: number; uses: number }>()

  constructor(look: Look) {
    this.scene.addChild(this.root)
    const linear = (v: number) => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    for (const [name, { colour, metalness, roughness }] of Object.entries(look)) {
      const rgb = [1, 3, 5].map(i => linear(parseInt(colour.slice(i, i + 2), 16) / 255))
      this.materials.set(name as Material, this.document.createMaterial(name).setBaseColorFactor([rgb[0], rgb[1], rgb[2], 1]).setMetallicFactor(metalness).setRoughnessFactor(roughness))
    }
  }

  mesh(name: string, shape: Shape) {
    const mesh = this.document.createMesh(name), normal = vertices(shape)
    for (const [materialName, material] of this.materials) {
      const index: number[] = [], position: number[] = [], normals: number[] = [], colour: number[] = [], seen = new Map<string, number>()
      shape.faces.forEach((f, face) => {
        if (f.material !== materialName) return
        f.points.forEach((p, i) => {
          const n = normal(face, i), t = f.tints[i], c = (typeof t === 'number' ? [t, t, t] : t).map(v => Math.round(Math.min(1, Math.max(0, v)) * 255))
          const k = [...p.map(v => Math.round(v * 2e4)), ...n.map(v => Math.round(v * 500)), ...c].join()
          if (!seen.has(k)) { seen.set(k, seen.size); position.push(...p); normals.push(...n); colour.push(...c, 255) }
          index.push(seen.get(k)!)
        })
      })
      if (!index.length) continue
      const attribute = (type: 'VEC3' | 'VEC4' | 'SCALAR', array: Float32Array | Uint8Array | Uint16Array | Uint32Array) =>
        this.document.createAccessor().setType(type).setArray(array).setBuffer(this.buffer)
      mesh.addPrimitive(this.document.createPrimitive().setMaterial(material)
        .setIndices(attribute('SCALAR', seen.size < 65536 ? new Uint16Array(index) : new Uint32Array(index)))
        .setAttribute('POSITION', attribute('VEC3', new Float32Array(position)))
        .setAttribute('NORMAL', attribute('VEC3', new Float32Array(normals)))
        .setAttribute('COLOR_0', attribute('VEC4', new Uint8Array(colour)).setNormalized(true)))
    }
    this.meshes.set(name, mesh)
    this.counts.set(name, { stored: shape.faces.length, uses: 0 })
    return this
  }

  place(mesh: string, matrix = new Matrix4(), name = mesh) {
    this.counts.get(mesh)!.uses++
    this.root.addChild(this.document.createNode(name).setMesh(this.meshes.get(mesh)!).setMatrix(matrix.toArray() as never))
    return this
  }

  async save(file: string) {
    writeFileSync(file, await new NodeIO().writeBinary(this.document))
    const rows = [...this.counts].map(([name, { stored, uses }]) => ({ name, stored, uses, drawn: stored * uses })).sort((a, b) => b.drawn - a.drawn)
    for (const r of rows) console.log(r.name.padEnd(20), String(r.stored).padStart(6), 'x', String(r.uses).padStart(3), '=', String(r.drawn).padStart(6))
    console.log('drawn triangles', rows.reduce((s, r) => s + r.drawn, 0), 'nodes', rows.reduce((s, r) => s + r.uses, 0))
  }
}
