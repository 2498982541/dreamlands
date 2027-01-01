// Repeatable chance.
const { floor } = Math

/** Seeded random numbers, 0 to 1 (mulberry32). */
export function random(seed: number) {
  return () => {
    seed = seed + 0x6d2b79f5 | 0
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 2 ** 32
  }
}
const next = random(1926)
const value = Float64Array.from({ length: 4096 }, () => next() * 2 - 1)
/** A fixed number from -1 to 1 for each lattice point. */
export const hash = (i: number, j: number, k: number) => {
  const h = Math.imul(i, 0x27d4eb2d) ^ Math.imul(j, 0x165667b1) ^ Math.imul(k, 0x9e3779b1)
  return value[(h ^ h >>> 15 ^ h >>> 7) & 4095]
}

/** Noise that is linear inside every tetrahedron of a simplex lattice: flat facets with sharp edges between them. */
export function facet(x: number, y: number, z: number) {
  const skew = (x + y + z) / 3
  x += skew; y += skew; z += skew
  const i = floor(x), j = floor(y), k = floor(z), a = x - i, b = y - j, c = z - k
  const v0 = hash(i, j, k), v3 = hash(i + 1, j + 1, k + 1)
  if (a >= b) {
    if (b >= c) return v0 * (1 - a) + hash(i + 1, j, k) * (a - b) + hash(i + 1, j + 1, k) * (b - c) + v3 * c
    if (a >= c) return v0 * (1 - a) + hash(i + 1, j, k) * (a - c) + hash(i + 1, j, k + 1) * (c - b) + v3 * b
    return v0 * (1 - c) + hash(i, j, k + 1) * (c - a) + hash(i + 1, j, k + 1) * (a - b) + v3 * b
  }
  if (a >= c) return v0 * (1 - b) + hash(i, j + 1, k) * (b - a) + hash(i + 1, j + 1, k) * (a - c) + v3 * c
  if (b >= c) return v0 * (1 - b) + hash(i, j + 1, k) * (b - c) + hash(i, j + 1, k + 1) * (c - a) + v3 * a
  return v0 * (1 - c) + hash(i, j, k + 1) * (c - b) + hash(i, j + 1, k + 1) * (b - a) + v3 * a
}

export const smooth = (a: number, b: number, v: number) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
/** Slow noise for bending things. */
export function drift(x: number, y: number, z: number) {
  const i = floor(x), j = floor(y), k = floor(z), a = smooth(0, 1, x - i), b = smooth(0, 1, y - j), c = smooth(0, 1, z - k)
  const row = (dj: number, dk: number) => hash(i, j + dj, k + dk) * (1 - a) + hash(i + 1, j + dj, k + dk) * a
  return (row(0, 0) * (1 - b) + row(1, 0) * b) * (1 - c) + (row(0, 1) * (1 - b) + row(1, 1) * b) * c
}
