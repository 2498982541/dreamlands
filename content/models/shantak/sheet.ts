// Everything is measured in pixels of the sheet's side view: x towards the tail, y down, w sideways from the middle.
import { Vector3 } from 'three'

export const PX = 1 / 62
export const world = (x: number, y: number, w = 0) => new Vector3(w * PX, (492 - y) * PX, (460 - x) * PX)
export const onSheet = (p: Vector3): [number, number, number] => [460 - p.z / PX, 492 - p.y / PX, p.x / PX]

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }

/** Smooth curve through rows of numbers; `at` gives where each row lies along the curve. */
export function curve(rows: number[][], at: number[]) {
  const slope = rows.map((_, i) => {
    const a = Math.max(0, i - 1), b = Math.min(rows.length - 1, i + 1)
    return rows[i].map((_, k) => (rows[b][k] - rows[a][k]) / (at[b] - at[a]))
  })
  return (s: number) => {
    let i = 0
    while (i < at.length - 2 && s > at[i + 1]) i++
    const h = at[i + 1] - at[i], t = clamp((s - at[i]) / h), u = 1 - t
    return rows[i].map((p, k) => u * u * (1 + 2 * t) * p + t * u * u * h * slope[i][k]
      + t * t * (3 - 2 * t) * rows[i + 1][k] - t * t * u * h * slope[i + 1][k])
  }
}

/** Smooth line through points, addressed by the share of its length. */
export function line(points: Vector3[]) {
  const at = [0]
  for (let i = 1; i < points.length; i++) at.push(at[i - 1] + points[i].distanceTo(points[i - 1]))
  const length = at.at(-1)!, f = curve(points.map(p => p.toArray()), at)
  return { length, at: (t: number) => new Vector3().fromArray(f(t * length)), knots: at.map(a => a / length) }
}

export function random(seed: number) {
  return () => {
    seed = seed + 0x6d2b79f5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}
