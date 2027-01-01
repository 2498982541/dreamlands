import { random } from '../../src/core/random.ts'
import { field } from '../../src/core/coordinates.ts'
import { chartX, chartZ, clamp, smooth, mix } from '../../src/terrain/field.ts'

export const { width: w, height: h, minX, minZ, step } = field
export const size = w * h
export const X = (i: number) => minX + (i + .5) * step
export const Z = (j: number) => minZ + (j + .5) * step
export const column = (x: number) => Math.floor((x - minX) / step)
export const row = (z: number) => Math.floor((z - minZ) / step)

const rng = random('folds')
const noise = Float32Array.from({ length: 65536 }, () => rng() * 2 - 1)
function at(x: number, y: number) {
  return noise[(x & 255) + (y & 255) * 256]
}
export function roll(x: number, z: number, scale: number) {
  const u = (.8 * x - .6 * z) / scale, v = (.6 * x + .8 * z) / scale, i = Math.floor(u), j = Math.floor(v), t = smooth(u - i)
  return mix(mix(at(i, j), at(i + 1, j), t), mix(at(i, j + 1), at(i + 1, j + 1), t), smooth(v - j))
}

export function inside(x: number, z: number, ring: number[]) {
  let odd = false
  for (let i = 0, k = ring.length - 2; i < ring.length; k = i, i += 2) {
    const a = ring[i + 1], b = ring[k + 1]
    if ((a > z) !== (b > z) && x < ring[i] + (z - a) * (ring[k] - ring[i]) / (b - a)) odd = !odd
  }
  return odd
}

export function raster(rings: number[][]) {
  const mask = new Uint8Array(size)
  for (const ring of rings) {
    for (let j = 0; j < h; j++) {
      const y = Z(j) / 16 + 719
      const cuts: number[] = []
      for (let i = 0, k = ring.length - 2; i < ring.length; k = i, i += 2) {
        const a = ring[i + 1], b = ring[k + 1]
        if ((a > y) !== (b > y)) cuts.push(Math.round((chartX(ring[i] + (ring[k] - ring[i]) * (y - a) / (b - a)) - minX) / step))
      }
      cuts.sort((a, b) => a - b)
      for (let i = 0; i < cuts.length; i += 2) mask.fill(1, j * w + Math.max(0, cuts[i]), j * w + Math.min(w, cuts[i + 1]))
    }
  }
  return mask
}

// Two sweeps of the eight-neighbour chamfer metric, shoreline half way between cells.
export function distance(rings: number[][]) {
  return signedDistance(raster(rings))
}

export function signedDistance(mask: Uint8Array) {
  const d = new Float32Array(size).fill(1e6)
  for (let j = 0, p = 0; j < h; j++) for (let i = 0; i < w; i++, p++) {
    if (i && mask[p] !== mask[p - 1]) d[p] = d[p - 1] = 4
    if (j && mask[p] !== mask[p - w]) d[p] = d[p - w] = 4
  }
  for (let i = 1; i < w; i++) d[i] = Math.min(d[i], d[i - 1] + 8)
  for (let j = 1, p = w; j < h; j++) for (let i = 0; i < w; i++, p++)
    d[p] = Math.min(d[p], d[p - w] + 8, i ? d[p - 1] + 8 : 1e6,
      i ? d[p - w - 1] + 11.314 : 1e6, i + 1 < w ? d[p - w + 1] + 11.314 : 1e6)
  for (let p = size - 2; p >= size - w; p--) d[p] = Math.min(d[p], d[p + 1] + 8)
  for (let j = h - 2, p = size - w - 1; j >= 0; j--) for (let i = w - 1; i >= 0; i--, p--)
    d[p] = Math.min(d[p], d[p + w] + 8, i + 1 < w ? d[p + 1] + 8 : 1e6,
      i ? d[p + w - 1] + 11.314 : 1e6, i + 1 < w ? d[p + w + 1] + 11.314 : 1e6)
  for (let p = 0; p < size; p++) if (!mask[p]) d[p] *= -1
  return d
}

export function segment(x: number, z: number, u: number, v: number, r: number,
  apply: (p: number, d: number, t: number) => void) {
  const i0 = Math.max(0, column(Math.min(x, u) - r)), i1 = Math.min(w - 1, column(Math.max(x, u) + r))
  const j0 = Math.max(0, row(Math.min(z, v) - r)), j1 = Math.min(h - 1, row(Math.max(z, v) + r))
  const a = u - x, b = v - z, len = a * a + b * b || 1
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const dx = X(i) - x, dz = Z(j) - z, t = clamp((a * dx + b * dz) / len)
    const d2 = (dx - t * a) ** 2 + (dz - t * b) ** 2
    if (d2 < r * r) apply(j * w + i, Math.sqrt(d2), t)
  }
}

export function polyline(line: number[], stride: number, r: number,
  apply: (p: number, d: number, i: number, t: number) => void) {
  for (let i = 0; i < line.length - stride; i += stride)
    segment(chartX(line[i]), chartZ(line[i + 1]), chartX(line[i + stride]), chartZ(line[i + stride + 1]), r,
      (p, d, t) => apply(p, d, i, t))
}
