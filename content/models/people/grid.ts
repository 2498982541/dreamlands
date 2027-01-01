// A sampled distance field: analytic shapes and simulated cloth become one solid, and the solid an economical mesh.
import { MeshoptSimplifier } from 'meshoptimizer'
import { clamp, smin, type Field } from './sdf.ts'

await MeshoptSimplifier.ready
export interface Surface { position: number[]; index: number[]; normal: number[] }

export class Grid {
  lo: number[]; n: number[]; cell: number; value: Float32Array
  constructor(lo: number[], hi: number[], cell: number) {
    this.lo = lo; this.cell = cell
    this.n = lo.map((l, k) => Math.ceil((hi[k] - l) / cell) + 1)
    this.value = new Float32Array(this.n[0] * this.n[1] * this.n[2]).fill(1)
  }
  like() { const g = new Grid([0, 0, 0], [0, 0, 0], this.cell); g.lo = this.lo; g.n = this.n; g.value = this.value.slice(); return g }
  id(i: number, j: number, k: number) { return i + this.n[0] * (j + this.n[1] * k) }

  /** Adds a solid. Blocks far from its surface are not looked at closely. */
  add(f: Field, k = 0) {
    const [nx, ny, nz] = this.n, { cell, lo, value } = this, B = 4, far = B * cell * 1.1
    for (let c = 0; c < nz; c += B) for (let b = 0; b < ny; b += B) for (let a = 0; a < nx; a += B) {
      const middle = f(lo[0] + (a + B / 2) * cell, lo[1] + (b + B / 2) * cell, lo[2] + (c + B / 2) * cell), close = Math.abs(middle) < far
      for (let z = c; z < Math.min(nz, c + B); z++) for (let y = b; y < Math.min(ny, b + B); y++) for (let x = a; x < Math.min(nx, a + B); x++) {
        const i = this.id(x, y, z), d = close ? f(lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell) : middle
        value[i] = k ? smin(value[i], d, k) : Math.min(value[i], d)
      }
    }
    return this
  }
  /** Changes every value that lies near the surface. */
  change(f: (d: number, x: number, y: number, z: number) => number, near = 1e9) {
    const [nx, ny, nz] = this.n, { cell, lo, value } = this
    for (let z = 0, i = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++, i++)
      if (Math.abs(value[i]) < near) value[i] = f(value[i], lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell)
    return this
  }

  /** Adds cloth of a thickness (half of it on either side). */
  sheet(p: ArrayLike<number>, index: ArrayLike<number>, half: number, melt = 0) {
    const { cell, lo, n, value } = this, reach = half + 1.8 * cell, own = new Float32Array(value.length).fill(1)
    for (let t = 0; t < index.length; t += 3) {
      const [a, b, c] = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3], from: number[] = [], to: number[] = []
      for (let k = 0; k < 3; k++) {
        from.push(Math.max(0, Math.ceil((Math.min(p[a + k], p[b + k], p[c + k]) - reach - lo[k]) / cell)))
        to.push(Math.min(n[k] - 1, Math.floor((Math.max(p[a + k], p[b + k], p[c + k]) + reach - lo[k]) / cell)))
      }
      for (let z = from[2]; z <= to[2]; z++) for (let y = from[1]; y <= to[1]; y++) for (let x = from[0]; x <= to[0]; x++) {
        const i = this.id(x, y, z), d = triangle(lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell, p, a, b, c)
        if (d < own[i]) own[i] = d
      }
    }
    for (let i = 0; i < own.length; i++) if (own[i] < reach) value[i] = melt ? smin(value[i], own[i] - half, melt) : Math.min(value[i], own[i] - half)
    return this
  }

  /** Makes everything solid that a ball of radius `narrow` cannot reach from outside: in space, and above `recess` also within every horizontal slice. */
  fill(recess: Field, narrow = 0) {
    const [nx, ny, nz] = this.n, { value, cell, lo } = this, seen = new Uint8Array(value.length), stack = new Int32Array(value.length), layer = nx * ny
    let size = 0
    let wide = narrow
    const visit = (j: number) => { if (!seen[j] && value[j] > wide) { seen[j] = 1; stack[size++] = j } }
    const spread = (i: number) => {
      const z = Math.floor(i / layer), y = Math.floor((i - z * layer) / nx), x = i - z * layer - y * nx
      if (x > 0) visit(i - 1)
      if (x < nx - 1) visit(i + 1)
      if (y > 0) visit(i - nx)
      if (y < ny - 1) visit(i + nx)
      if (z > 0) visit(i - layer)
      if (z < nz - 1) visit(i + layer)
    }
    visit(0)
    while (size) spread(stack[--size])
    // from the middle of the open space back to the walls
    if (narrow) {
      wide = 0
      const edge = Array.from(seen.keys()).filter(i => seen[i] && value[i] < narrow + 1.8 * cell)
      for (let step = 0, front = edge; step <= Math.ceil(narrow / cell * 1.3) && front.length; step++) {
        for (const i of front) spread(i)
        front = Array.from(stack.subarray(0, size)); size = 0
      }
    }
    const flat = new Uint8Array(nx * nz)
    for (let y = 0; y < ny; y++) {
      flat.fill(0)
      const wet = (x: number, z: number) => { const i = x + nx * z; if (!flat[i] && value[this.id(x, y, z)] > 0) { flat[i] = 1; stack[size++] = i } }
      for (let x = 0; x < nx; x++) { wet(x, 0); wet(x, nz - 1) }
      for (let z = 0; z < nz; z++) { wet(0, z); wet(nx - 1, z) }
      while (size) {
        const i = stack[--size], z = Math.floor(i / nx), x = i - z * nx
        if (x > 0) wet(x - 1, z)
        if (x < nx - 1) wet(x + 1, z)
        if (z > 0) wet(x, z - 1)
        if (z < nz - 1) wet(x, z + 1)
      }
      for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) if (!flat[x + nx * z] && lo[1] + y * cell > recess(lo[0] + x * cell, lo[1] + y * cell, lo[2] + z * cell)) seen[this.id(x, y, z)] = 0
    }
    for (let i = 0; i < value.length; i++) if (!seen[i] && value[i] > 0) value[i] = -Math.max(value[i], cell * 2.5)
    return this
  }

  /** Softens the values; one pass takes away ripples of one cell. */
  blur(passes = 1) {
    const [nx, ny, nz] = this.n, step = [1, nx, nx * ny]
    for (let pass = 0; pass < passes; pass++) for (let axis = 0; axis < 3; axis++) {
      const from = this.value.slice(), d = step[axis]
      for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1, i = this.id(1, y, z); x < nx - 1; x++, i++)
        this.value[i] = from[i] * 0.5 + (from[i - d] + from[i + d]) * 0.25
    }
    return this
  }

  at: Field = (x, y, z) => {
    const { lo, cell, n, value } = this
    const fx = clamp((x - lo[0]) / cell, 0, n[0] - 1.001), fy = clamp((y - lo[1]) / cell, 0, n[1] - 1.001), fz = clamp((z - lo[2]) / cell, 0, n[2] - 1.001)
    const i = Math.floor(fx), j = Math.floor(fy), k = Math.floor(fz), a = fx - i, b = fy - j, c = fz - k, o = i + n[0] * (j + n[1] * k), dy = n[0], dz = n[0] * n[1]
    const x0 = value[o] + a * (value[o + 1] - value[o]), x1 = value[o + dy] + a * (value[o + dy + 1] - value[o + dy])
    const x2 = value[o + dz] + a * (value[o + dz + 1] - value[o + dz]), x3 = value[o + dz + dy] + a * (value[o + dz + dy + 1] - value[o + dz + dy])
    const y0 = x0 + b * (x1 - x0), y1 = x2 + b * (x3 - x2)
    return y0 + c * (y1 - y0)
  }

  /** Surface nets. */
  surface(): Surface {
    const { cell, lo, value, n: [nx, ny, nz] } = this, vertex = new Int32Array(value.length).fill(-1), position: number[] = [], index: number[] = []
    const corner = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1]
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const o = this.id(i, j, k)
      let below = 0
      for (let c = 0; c < 8; c++) if (value[o + corner[c]] < 0) below++
      if (!below || below === 8) continue
      let sx = 0, sy = 0, sz = 0, count = 0
      for (let c = 0; c < 8; c++) for (const bit of [1, 2, 4]) if (!(c & bit)) {
        const a = value[o + corner[c]], b = value[o + corner[c | bit]]
        if (a < 0 === b < 0) continue
        const t = a / (a - b)
        sx += (c & 1) + (bit === 1 ? t : 0); sy += (c >> 1 & 1) + (bit === 2 ? t : 0); sz += (c >> 2) + (bit === 4 ? t : 0); count++
      }
      vertex[o] = position.length / 3
      position.push(lo[0] + (i + sx / count) * cell, lo[1] + (j + sy / count) * cell, lo[2] + (k + sz / count) * cell)
    }
    const quad = (a: number, b: number, c: number, d: number, flip: boolean) => index.push(...flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d])
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
      const o = this.id(i, j, k), inside = value[o] < 0, q = (a: number, b: number, c: number) => vertex[this.id(i - a, j - b, k - c)]
      if (inside !== value[o + 1] < 0) quad(q(0, 0, 0), q(0, 1, 0), q(0, 1, 1), q(0, 0, 1), !inside)
      if (inside !== value[o + nx] < 0) quad(q(0, 0, 0), q(0, 0, 1), q(1, 0, 1), q(1, 0, 0), !inside)
      if (inside !== value[o + nx * ny] < 0) quad(q(0, 0, 0), q(1, 0, 0), q(1, 1, 0), q(0, 1, 0), !inside)
    }
    return { position, index, normal: normals(position, index) }
  }
}

/** Distance from a point to the triangle with corners at offsets a, b, c of p. */
function triangle(x: number, y: number, z: number, p: ArrayLike<number>, a: number, b: number, c: number) {
  const abx = p[b] - p[a], aby = p[b + 1] - p[a + 1], abz = p[b + 2] - p[a + 2], acx = p[c] - p[a], acy = p[c + 1] - p[a + 1], acz = p[c + 2] - p[a + 2]
  const apx = x - p[a], apy = y - p[a + 1], apz = z - p[a + 2]
  const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz
  const at = (u: number, v: number) => Math.sqrt((apx - u * abx - v * acx) ** 2 + (apy - u * aby - v * acy) ** 2 + (apz - u * abz - v * acz) ** 2)
  if (d1 <= 0 && d2 <= 0) return at(0, 0)
  const bb = abx * abx + aby * aby + abz * abz, cc = acx * acx + acy * acy + acz * acz, bc = abx * acx + aby * acy + abz * acz
  const d3 = d1 - bb, d4 = d2 - bc
  if (d3 >= 0 && d4 <= d3) return at(1, 0)
  const vc = d1 * d4 - d3 * d2
  if (vc <= 0 && d1 >= 0 && d3 <= 0) return at(d1 / (d1 - d3), 0)
  const d5 = d1 - bc, d6 = d2 - cc
  if (d6 >= 0 && d5 <= d6) return at(0, 1)
  const vb = d5 * d2 - d1 * d6
  if (vb <= 0 && d2 >= 0 && d6 <= 0) return at(0, d2 / (d2 - d6))
  const va = d3 * d6 - d5 * d4
  if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6); return at(1 - w, w) }
  const s = va + vb + vc
  return at(vb / s, vc / s)
}

export function normals(position: ArrayLike<number>, index: ArrayLike<number>) {
  const out = new Array<number>(position.length).fill(0)
  for (let t = 0; t < index.length; t += 3) {
    const v = [index[t] * 3, index[t + 1] * 3, index[t + 2] * 3], [a, b, c] = v
    const e = [0, 1, 2].map(k => position[b + k] - position[a + k]), f = [0, 1, 2].map(k => position[c + k] - position[a + k])
    const n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], l = Math.hypot(...n) || 1
    v.forEach((i, m) => {
      const [j, h] = [v[(m + 1) % 3], v[(m + 2) % 3]], p = [0, 1, 2].map(k => position[j + k] - position[i + k]), q = [0, 1, 2].map(k => position[h + k] - position[i + k])
      const angle = Math.acos(clamp((p[0] * q[0] + p[1] * q[1] + p[2] * q[2]) / ((Math.hypot(...p) * Math.hypot(...q)) || 1), -1, 1))
      for (let k = 0; k < 3; k++) out[i + k] += n[k] / l * angle
    })
  }
  for (let i = 0; i < out.length; i += 3) { const l = Math.hypot(out[i], out[i + 1], out[i + 2]) || 1; for (let k = 0; k < 3; k++) out[i + k] /= l }
  return out
}

/** Fewer triangles where the form is calm; `care` above 1 keeps more of them near a place. */
export function simplify(mesh: Surface, triangles: number, care: Field = () => 1, bend = 0.5, lock?: Uint8Array): Surface {
  const weighted = mesh.normal.slice()
  for (let i = 0; i < weighted.length; i += 3) { const c = care(mesh.position[i], mesh.position[i + 1], mesh.position[i + 2]); for (let k = 0; k < 3; k++) weighted[i + k] *= c }
  const [index] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(mesh.index), Float32Array.from(mesh.position), 3,
    Float32Array.from(weighted), 3, [bend, bend, bend], lock ?? null, triangles * 3, 1, ['Regularize'])
  return keep(mesh, index)
}
/** The part of a mesh that these faces use. */
export function keep(mesh: Surface, faces: ArrayLike<number>): Surface {
  const used = new Map<number, number>(), position: number[] = [], normal: number[] = [], index: number[] = []
  for (let t = 0; t < faces.length; t++) {
    const i = faces[t]
    if (!used.has(i)) { used.set(i, used.size); position.push(...mesh.position.slice(i * 3, i * 3 + 3)); normal.push(...mesh.normal.slice(i * 3, i * 3 + 3)) }
    index.push(used.get(i)!)
  }
  return { position, index, normal }
}
/** Drops faces that lie wholly where `hidden` is true. */
export type Hidden = (x: number, y: number, z: number, n: number[]) => boolean
export const bare = (mesh: Surface, hidden: Hidden) => {
  const gone = Array.from({ length: mesh.position.length / 3 }, (_, i) => hidden(mesh.position[i * 3], mesh.position[i * 3 + 1], mesh.position[i * 3 + 2], mesh.normal.slice(i * 3, i * 3 + 3)))
  const faces: number[] = []
  for (let t = 0; t < mesh.index.length; t += 3) if (!(gone[mesh.index[t]] && gone[mesh.index[t + 1]] && gone[mesh.index[t + 2]])) faces.push(mesh.index[t], mesh.index[t + 1], mesh.index[t + 2])
  return keep(mesh, faces)
}
