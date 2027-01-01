// Sculpting with distance fields: rods, eggs and plates that melt into one another or are cut away.
import { Matrix4, Vector3 } from 'three'

export type P = readonly [x: number, y: number, z: number]
export type Field = (x: number, y: number, z: number) => number
export const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
export const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / (k || 1); return Math.min(a, b) - h * h * k / 4 }
export const v3 = (p: P) => new Vector3(...p)
const long = (x: number, y: number, z: number) => Math.sqrt(x * x + y * y + z * z)

/** Axes of a limb: y runs from `from` to `to`, z towards `front`; the unit is `unit` metres. */
export function limb(from: Vector3, to: Vector3, front: Vector3, unit = 1) {
  const y = to.clone().sub(from).normalize(), z = front.clone().addScaledVector(y, -front.dot(y)).normalize(), x = y.clone().cross(z)
  return new Matrix4().makeBasis(x.multiplyScalar(unit), y.multiplyScalar(unit), z.multiplyScalar(unit)).setPosition(from)
}

interface Shape { x: number; y: number; z: number; r: number; k: number; cut: boolean; f: Field }

export class Sculpt {
  shapes: Shape[]
  frame: Matrix4
  /** Shifts heights before anything is placed. */
  warp = (y: number) => y
  scale: number
  constructor(frame = new Matrix4(), shapes: Shape[] = []) { this.frame = frame; this.shapes = shapes; this.scale = Math.cbrt(Math.abs(frame.determinant())) }
  /** The same sculpture seen from other axes; mirrored axes are welcome. */
  on(frame: Matrix4) { return new Sculpt(frame, this.shapes) }
  private put(centre: Vector3, r: number, k: number, f: Field) {
    this.shapes.push({ x: centre.x, y: centre.y, z: centre.z, r, k: Math.abs(k) * this.scale, cut: k < 0 || Object.is(k, -0), f })
    return this
  }
  /** Round rod. A negative k cuts it out. */
  rod(k: number, a: P, b: P, r1: number, r2 = r1) {
    const p = new Vector3(a[0], this.warp(a[1]), a[2]).applyMatrix4(this.frame), q = new Vector3(b[0], this.warp(b[1]), b[2]).applyMatrix4(this.frame), s = this.scale, ra = r1 * s, rb = r2 * s
    const dx = q.x - p.x, dy = q.y - p.y, dz = q.z - p.z, l = dx * dx + dy * dy + dz * dz || 1e-12, { x: ax, y: ay, z: az } = p
    return this.put(p.clone().lerp(q, 0.5), Math.sqrt(l) / 2 + Math.max(ra, rb), k, (x, y, z) => {
      const px = x - ax, py = y - ay, pz = z - az, t = Math.min(1, Math.max(0, (px * dx + py * dy + pz * dz) / l))
      return long(px - t * dx, py - t * dy, pz - t * dz) - ra - (rb - ra) * t
    })
  }
  chain(k: number, points: readonly (readonly [number, number, number, number])[]) {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]]
      this.rod(k, [a[0], a[1], a[2]], [b[0], b[1], b[2]], a[3], b[3])
    }
    return this
  }
  /** Ellipsoid with half axes r, turned by angles in degrees about x, y, z in turn. */
  egg(k: number, c: P, r: P, turn: P = [0, 0, 0]) {
    const own = new Matrix4().makeTranslation(c[0], this.warp(c[1]), c[2]), d = Math.PI / 180
    own.multiply(new Matrix4().makeRotationZ(turn[2] * d)).multiply(new Matrix4().makeRotationY(turn[1] * d)).multiply(new Matrix4().makeRotationX(turn[0] * d))
    const world = this.frame.clone().multiply(own), e = world.clone().invert().elements, s = this.scale, [rx, ry, rz] = r
    return this.put(new Vector3().setFromMatrixPosition(world), Math.max(...r) * s, k, (x, y, z) => {
      const px = (e[0] * x + e[4] * y + e[8] * z + e[12]) / rx, py = (e[1] * x + e[5] * y + e[9] * z + e[13]) / ry, pz = (e[2] * x + e[6] * y + e[10] * z + e[14]) / rz
      const k0 = long(px, py, pz), k1 = long(px / rx, py / ry, pz / rz)
      return (k1 ? k0 * (k0 - 1) / k1 : -Math.min(rx, ry, rz)) * s
    })
  }
  /** Rounded box with half sides h. */
  box(k: number, c: P, h: P, round = 0, turn: P = [0, 0, 0]) {
    const own = new Matrix4().makeTranslation(...c), d = Math.PI / 180
    own.multiply(new Matrix4().makeRotationZ(turn[2] * d)).multiply(new Matrix4().makeRotationY(turn[1] * d)).multiply(new Matrix4().makeRotationX(turn[0] * d))
    const world = this.frame.clone().multiply(own), e = world.clone().invert().elements, s = this.scale, [hx, hy, hz] = h.map(v => v - round)
    return this.put(new Vector3().setFromMatrixPosition(world), Math.hypot(...h) * s, k, (x, y, z) => {
      const px = Math.abs(e[0] * x + e[4] * y + e[8] * z + e[12]) - hx, py = Math.abs(e[1] * x + e[5] * y + e[9] * z + e[13]) - hy, pz = Math.abs(e[2] * x + e[6] * y + e[10] * z + e[14]) - hz
      return (long(Math.max(px, 0), Math.max(py, 0), Math.max(pz, 0)) + Math.min(0, Math.max(px, py, pz)) - round) * s
    })
  }
  /** Any field in the coordinates of the frame, known to stay within r of c. */
  form(k: number, c: P, r: number, f: Field) {
    const e = this.frame.clone().invert().elements, s = this.scale
    return this.put(v3(c).applyMatrix4(this.frame), r * s, k, (x, y, z) =>
      f(e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]) * s)
  }
  /** Side of the cells in which the far shapes are sorted out once. */
  static cell = 0.07
  private cells = new Map<number, Shape[]>()
  private counted = 0
  at: Field = (x, y, z) => {
    if (this.counted !== this.shapes.length) { this.cells.clear(); this.counted = this.shapes.length }
    const c = Sculpt.cell, i = Math.floor(x / c), j = Math.floor(y / c), k = Math.floor(z / c), key = i + 2048 + 4096 * (j + 2048 + 4096 * (k + 2048))
    let near = this.cells.get(key)
    if (!near) this.cells.set(key, near = this.sort((i + 0.5) * c, (j + 0.5) * c, (k + 0.5) * c, c * 0.87))
    return blend(near, x, y, z)
  }
  private sort(x: number, y: number, z: number, r: number) {
    const d = blend(this.shapes, x, y, z), spare = r * 2.4
    return this.shapes.filter(s => { const near = long(x - s.x, y - s.y, z - s.z) - s.r - spare; return s.cut ? near < 1.5 * s.k - d : near < d + 1.5 * s.k })
  }
}
function blend(shapes: Shape[], x: number, y: number, z: number) {
  let d = 1e3
  for (let i = 0; i < shapes.length; i++) {
    const s = shapes[i], near = long(x - s.x, y - s.y, z - s.z) - s.r
    if (s.cut) { if (near < s.k - d) d = -smin(-d, s.f(x, y, z), s.k) }
    else if (near < d + s.k) d = smin(d, s.f(x, y, z), s.k)
  }
  return d
}
/** The other side of the body. */
export const mirror = (m: Matrix4) => new Matrix4().makeScale(-1, 1, 1).multiply(m)
