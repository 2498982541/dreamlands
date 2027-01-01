import { mix, smooth } from './field.ts'

export const grain = (x: number, z: number) => ((Math.imul(x, 73856093) ^ Math.imul(z, 19349663)) * 2246822519 >>> 0) / 2 ** 32

// Rounded noise, 0 to 1, with knots every span metres.
export function drift(x: number, z: number, span: number) {
  const u = x / span, v = z / span, i = Math.floor(u), j = Math.floor(v), a = smooth(u - i), b = smooth(v - j)
  return mix(mix(grain(i, j), grain(i + 1, j), a), mix(grain(i, j + 1), grain(i + 1, j + 1), a), b)
}

export type Way = readonly (readonly [number, number])[]
export function along(way: Way, x: number, z: number) {
  let d = Infinity, run = 0, at = 0
  for (let i = 1; i < way.length; i++) {
    const [a, b] = way[i - 1], u = way[i][0] - a, v = way[i][1] - b, l = Math.hypot(u, v)
    const t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (l * l))), e = Math.hypot(x - a - t * u, z - b - t * v)
    if (e < d) { d = e; at = run + t * l }
    run += l
  }
  return { d, at }
}

// Feet and carts make the ground of a place: lanes, a trodden apron before every door, and
// what grows here by itself between them.
export function worn(yards: readonly (readonly [x: number, z: number, r: number])[], lanes: readonly Way[], width = 2, wild = 'meadow') {
  const reach = width + 6, boxes = lanes.map(way => {
    const xs = way.map(p => p[0]), zs = way.map(p => p[1])
    return [Math.min(...xs) - reach, Math.min(...zs) - reach, Math.max(...xs) + reach, Math.max(...zs) + reach]
  })
  return (x: number, z: number) => {
    const n = .5 * drift(x, z, 6.3) + .32 * drift(x + 90, z, 2.1) + .18 * grain(Math.round(x), Math.round(z))
    let way = Infinity, yard = Infinity
    for (const [i, [l, t, r, b]] of boxes.entries()) if (x > l && z > t && x < r && z < b) way = Math.min(way, along(lanes[i], x, z).d)
    if (way < width * (.6 + .8 * n)) return 'road'
    for (const [a, b, r] of yards) yard = Math.min(yard, Math.hypot(x - a, z - b) - r)
    return yard < 9 * (n - .36) || way < width + 6 * (n - .42) ? 'stone' : wild
  }
}
