// Distance fields and the way from a field to an economical mesh.
import { MeshoptSimplifier } from 'meshoptimizer'

await MeshoptSimplifier.ready

export type Field = (x: number, y: number, z: number) => number
export const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k / 4 }
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k)

/** Math.hypot is many times slower, and the fields live on this. */
const long = (x: number, y: number, z: number) => Math.sqrt(x * x + y * y + z * z)

/** Rod from a to b, thickness r1 to r2. */
export function rod(x: number, y: number, z: number, a: number[], b: number[], r1: number, r2: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]
  const t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)))
  return long(px - t * dx, py - t * dy, pz - t * dz) - (r1 + (r2 - r1) * t)
}

/** Ellipsoid, turned by `turn` radians in the xy plane and by `yaw` in the xz plane. */
export function egg(x: number, y: number, z: number, c: number[], r: number[], turn = 0, yaw = 0) {
  let px = x - c[0], py = y - c[1], pz = z - c[2]
  if (yaw) { const q = Math.cos(yaw) * px + Math.sin(yaw) * pz; pz = Math.cos(yaw) * pz - Math.sin(yaw) * px; px = q }
  if (turn) { const q = Math.cos(turn) * px + Math.sin(turn) * py; py = Math.cos(turn) * py - Math.sin(turn) * px; px = q }
  const k0 = long(px / r[0], py / r[1], pz / r[2])
  const k1 = long(px / (r[0] * r[0]), py / (r[1] * r[1]), pz / (r[2] * r[2]))
  return k1 ? k0 * (k0 - 1) / k1 : -Math.min(...r)
}

export function gradient(f: Field, x: number, y: number, z: number, e = 0.25) {
  const g = [f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)]
  const l = Math.hypot(...g) || 1
  return [g[0] / l, g[1] / l, g[2] / l, l / (2 * e)]
}

/** Surface nets on a grid, pulled onto the surface. With `half`, the box starts at z = 0 and the cut lies exactly there. */
export function polygonize(f: Field, lo: number[], hi: number[], cell: number, half = false) {
  const n = lo.map((l, k) => Math.ceil((hi[k] - l) / cell) + 1), [nx, ny, nz] = n
  const value = new Float32Array(nx * ny * nz), id = (i: number, j: number, k: number) => i + nx * (j + ny * k)
  // blocks far from the surface get the sign of their middle
  const B = 4, far = B * cell * 1.3
  for (let k = 0; k < nz; k += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const middle = f(lo[0] + (i + B / 2) * cell, lo[1] + (j + B / 2) * cell, lo[2] + (k + B / 2) * cell)
    for (let c = k; c < Math.min(nz, k + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++)
      value[id(a, b, c)] = Math.abs(middle) > far ? middle : f(lo[0] + a * cell, lo[1] + b * cell, lo[2] + c * cell)
  }
  const vertex = new Int32Array(value.length).fill(-1), position: number[] = [], index: number[] = []
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let sum = [0, 0, 0], count = 0
    const v = (c: number) => value[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]
    for (let c = 0; c < 8; c++) for (const bit of [1, 2, 4]) if (!(c & bit)) {
      const a = v(c), b = v(c | bit)
      if (a < 0 === b < 0) continue
      const t = a / (a - b), q = [c & 1, c >> 1 & 1, c >> 2]
      q[bit >> 1] += t
      sum = sum.map((s, m) => s + q[m]); count++
    }
    if (!count) continue
    vertex[id(i, j, k)] = position.length / 3
    const p = [i, j, k].map((c, m) => lo[m] + (c + sum[m] / count) * cell)
    if (half && k === 0) p[2] = lo[2]
    for (let step = 0; step < 2; step++) {
      const [gx, gy, gz, slope] = gradient(f, p[0], p[1], p[2]), move = Math.max(-cell, Math.min(cell, f(p[0], p[1], p[2]) / Math.max(slope, 0.3)))
      p[0] -= gx * move; p[1] -= gy * move
      if (!(half && k === 0)) p[2] -= gz * move
    }
    position.push(...p)
  }
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => index.push(...flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d])
  for (let k = half ? 0 : 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const inside = value[id(i, j, k)] < 0, q = (a: number, b: number, c: number) => vertex[id(i - a, j - b, k - c)]
    if (k && inside !== value[id(i + 1, j, k)] < 0) quad(q(0, 0, 0), q(0, 1, 0), q(0, 1, 1), q(0, 0, 1), !inside)
    if (k && inside !== value[id(i, j + 1, k)] < 0) quad(q(0, 0, 0), q(0, 0, 1), q(1, 0, 1), q(1, 0, 0), !inside)
    if (inside !== value[id(i, j, k + 1)] < 0) quad(q(0, 0, 0), q(1, 0, 0), q(1, 1, 0), q(0, 1, 0), !inside)
  }
  return { position, index }
}

/** Cuts away everything where g is positive and leaves the cut open. */
export function clip(mesh: { position: number[]; index: number[] }, g: Field) {
  const position = [...mesh.position], index: number[] = [], cuts = new Map<string, number>()
  const value = (i: number) => g(position[i * 3], position[i * 3 + 1], position[i * 3 + 2]), side = Array.from({ length: position.length / 3 }, (_, i) => value(i))
  const cut = (a: number, b: number) => {
    const [p, q] = a < b ? [a, b] : [b, a], key = p + ',' + q
    if (!cuts.has(key)) {
      const t = side[p] / (side[p] - side[q])
      cuts.set(key, position.length / 3)
      for (let k = 0; k < 3; k++) position.push(position[p * 3 + k] + t * (position[q * 3 + k] - position[p * 3 + k]))
    }
    return cuts.get(key)!
  }
  for (let t = 0; t < mesh.index.length; t += 3) {
    const v = mesh.index.slice(t, t + 3), kept: number[] = []
    v.forEach((a, k) => {
      const b = v[(k + 1) % 3]
      if (side[a] <= 0) kept.push(a)
      if (side[a] <= 0 !== side[b] <= 0) kept.push(cut(a, b))
    })
    for (let k = 1; k + 1 < kept.length; k++) index.push(kept[0], kept[k], kept[k + 1])
  }
  return { position, index }
}

/** Fewer triangles where the form is calm. `care` above 1 keeps more of them near a point. */
export function simplify(f: Field, mesh: { position: number[]; index: number[] }, triangles: number, care: Field) {
  const count = mesh.position.length / 3, normal = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    const p = mesh.position.slice(i * 3, i * 3 + 3) as [number, number, number], g = gradient(f, ...p), c = care(...p)
    for (let k = 0; k < 3; k++) normal[i * 3 + k] = g[k] * c
  }
  const [index] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(mesh.index), Float32Array.from(mesh.position), 3,
    normal, 3, [0.5, 0.5, 0.5], null, triangles * 3, 1, ['Regularize'])
  const used = new Map<number, number>(), position: number[] = [], out: number[] = []
  for (const i of index) {
    if (!used.has(i)) { used.set(i, used.size); position.push(...mesh.position.slice(i * 3, i * 3 + 3)) }
    out.push(used.get(i)!)
  }
  return { position, index: out }
}
