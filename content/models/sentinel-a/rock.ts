// What the rock does to the figure: it is hewn in flat plates, and the beds of the mountain stand out as ledges.
import { at, evaluate, near, type Op } from './field.ts'
import { drift, facet, hash, smooth } from './noise.ts'

const { floor, sqrt, exp, max, min } = Math

/**
 * Height within the bedding. One folded stack of beds runs through the whole figure. It dips to the back at 0.6, less in
 * front, and sags between the knees; from the shoulders up it arches over the shoulder line and falls towards the breast.
 */
export function bed(x: number, y: number, z: number) {
  const breast = smooth(420, 560, y + 130 * exp(-(((x + 10) / 95) ** 2)))
  const past = (from: number) => { const t = (z - from) / 28; return 28 * (t > 20 ? t : Math.log1p(exp(t))) }
  // Between the knees the beds sag; under the knees they fall away to both sides of the shins in chevrons.
  const lap = max(0, min(x + 178, 208 - x)), low = smooth(260, 190, y), flank = low * smooth(0, 90, z) * max(0, -170 - x, x - 212)
  const jag = 4.5 * facet(x / 36, y / 60, z / 36) + 1.8 * facet(x / 15 + 3, y / 30, z / 15)
  return y - 0.6 * z + (0.18 - 0.25 * low * smooth(20, 120, z)) * past(0) + breast * 1.07 * past(40)
    + (1 - breast) * smooth(-190, 20, z) * (0.32 + 0.12 * low) * lap * lap / (lap + 30) + 0.42 * flank + 9 * drift(x / 190 + 3, y / 260, z / 190) + jag
}

/**
 * The beds from bottom to top as [foot of the cliff, lip], in heights of `bed`. Read from the sheet where it matters:
 * the chevrons under the knee, the tall cliff of the shin, the two folds of the knee, belly and breast, the lips of the mantle.
 */
const beds: [number, number][] = [[-166, -132], [-100, -66], [-33, 0], [32, 65], [97, 130], [160, 285], [326, 345], [392, 452], [474, 539], [574, 599], [627, 644], [686, 714], [748, 776]]
while (beds[0][0] > -420) { const [foot] = beds[0], t = 58 + 14 * hash(beds.length, 5, 9); beds.unshift([foot - t, foot - 0.52 * t]) }
while (beds.at(-1)![0] < 1300) { const lip = beds.at(-1)![1], tread = 26 + 8 * hash(beds.length, 5, 9); beds.push([lip + tread, lip + 2.1 * tread]) }
const base = Math.ceil(beds[0][0])
const bedAt = Int32Array.from({ length: 1800 }, (_, i) => max(0, beds.findIndex(b => b[0] > i + base) - 1))

/** Whether the last `ledge` stood in a cliff, 0 to 1. */
let steep = 0
/** Outward displacement of the ledges in metres: a sloping tread, a broken lip, a cliff that leans in under it. */
export function ledge(x: number, y: number, z: number, slip: number) {
  const s = bed(x, y, z) + slip
  let n = bedAt[max(0, min(1799, floor(s - base)))]
  while (beds[n + 1][0] <= s) n++
  const uneven = 1 + 0.5 * drift(x / 160, y / 160, z / 160 + 9), depth = (m: number) => 27 * uneven * sqrt(min(75, beds[m + 1][0] - beds[m][0]) / 60)
  const [foot, lip] = beds[n], top = beds[n + 1][0], deep = depth(n)
  steep = smooth(-2, 6, lip - s)
  if (s > lip) return deep * ((top - s) / (top - lip) - 0.4)
  const wx = x + 0.35 * z, wz = z - 0.35 * x, down = lip - s
  // Tall cliffs carry a lesser ledge that dies out here and there, before the shins at the latest.
  const high = (s - foot) / (lip - foot), lesser = smooth(45, 70, lip - foot) * smooth(-0.35, 0.05, drift(x / 90, y / 200, z / 90 + 4)) * smooth(10, -40, z)
  const step = lesser * 0.75 * deep * (high > 0.72 || high < 0.2 ? 0 : high > 0.42 ? (0.72 - high) / 0.3 : (high - 0.2) / 0.22)
  const cliff = 0.6 * deep - min(0.6 * down, (lip - foot > 80 ? 0.6 : 0.85) * deep) + step + min(1, down / 7) * (8 * facet(wx / 23, n * 5, wz / 23) - 2)
  const t = min(1, (s - foot) / 5)
  return cliff * t - 0.4 * depth(n - 1) * (1 - t)
}

/** A flat piece of the surface: its place, its normal, how soft its border is, how far its bed has slipped. */
interface Plate { x: number; y: number; z: number; nx: number; ny: number; nz: number; size: number; soft: number; slip: number }
const CELL = 24

/** Strews plates over the bare figure, close on faces and hands, wide on the cliffs. */
export function strew(ops: Op[], low: number[], high: number[]) {
  const plates: Plate[] = [], grid = new Map<number, Plate[]>(), key = (i: number, j: number, k: number) => i + 200 + 400 * (j + 200 + 400 * (k + 200))
  const [ni, nj, nk] = high.map((v, a) => Math.ceil((v - low[a]) / CELL))
  for (let n = 0; n < ni * nj * nk; n++) {
    // The cells in a scattered order, so that no rows show.
    const m = Number(BigInt(n) * 7919n % BigInt(ni * nj * nk)), i = m % ni, j = floor(m / ni) % nj, k = floor(m / ni / nj)
    const [x0, y0, z0] = [low[0] + i * CELL, low[1] + j * CELL, low[2] + k * CELL], half = CELL / 2
    if (Math.abs(evaluate(ops, x0 + half, y0 + half, z0 + half)) > CELL) continue
    const local = near(ops, x0 + half, y0 + half, z0 + half, CELL)
    for (let c = 0; c < 48; c++) {
      let x = x0 + CELL * (0.5 + 0.5 * hash(m, c, 1)), y = y0 + CELL * (0.5 + 0.5 * hash(m, c, 2)), z = z0 + CELL * (0.5 + 0.5 * hash(m, c, 3))
      let d = evaluate(local, x, y, z), nx = 0, ny = 0, nz = 0
      const coarse = at.plate, radius = (7 + 30 * coarse) * (0.95 + 0.4 * hash(m, c, 8))
      if (Math.abs(d) > 12) continue
      for (let step = 0; step < 2; step++) {
        const e = 0.3 * radius
        const g1 = evaluate(local, x + e, y - e, z - e), g2 = evaluate(local, x - e, y - e, z + e), g3 = evaluate(local, x - e, y + e, z - e), g4 = evaluate(local, x + e, y + e, z + e)
        nx = g1 - g2 - g3 + g4; ny = -g1 - g2 + g3 + g4; nz = -g1 + g2 - g3 + g4
        const l = Math.hypot(nx, ny, nz) || 1
        nx /= l; ny /= l; nz /= l
        x -= d * nx; y -= d * ny; z -= d * nz
        d = evaluate(local, x, y, z)
      }
      const ci = floor(x / CELL), cj = floor(y / CELL), ck = floor(z / CELL), reach = Math.ceil(radius / CELL)
      let free = Math.abs(d) < 1
      for (let u = -reach; free && u <= reach; u++) for (let v = -reach; free && v <= reach; v++) for (let w = -reach; free && w <= reach; w++)
        for (const p of grid.get(key(ci + u, cj + v, ck + w)) ?? []) if ((p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2 < radius ** 2) { free = false; break }
      if (!free) continue
      const tilt = 0.025 * coarse, plate = {
        x, y, z, nx: nx + tilt * hash(m, c, 4), ny: ny + tilt * hash(m, c, 5), nz: nz + tilt * hash(m, c, 6),
        size: (0.55 * radius) ** 2, soft: 2 * radius * (0.8 + 1.6 * coarse), slip: 2.5 * coarse * hash(m, c, 7),
      }
      plates.push(plate)
      const cell = key(ci, cj, ck), list = grid.get(cell)
      if (list) list.push(plate); else grid.set(cell, [plate])
    }
  }
  return plates
}

/** What is needed to carve the neighbourhood of a point. */
export interface Place { ops: Op[]; plates: Plate[] }
export const place = (ops: Op[], plates: Plate[], x: number, y: number, z: number, radius: number): Place =>
  ({ ops: near(ops, x, y, z, radius), plates: plates.filter(p => (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2 < (radius + 54) ** 2) })

/** The figure with all its rock, as a signed distance. */
export function solid({ ops, plates }: Place, x: number, y: number, z: number) {
  const bare = evaluate(ops, x, y, z)
  if (Math.abs(bare) > 45) return bare
  const { rock, plate, groove } = at
  let least = Infinity
  for (const p of plates) least = min(least, (p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2 - p.size)
  let sum = 0, flat = 0, slip = 0
  for (const p of plates) {
    const w = 1 - ((p.x - x) ** 2 + (p.y - y) ** 2 + (p.z - z) ** 2 - p.size - least) / p.soft
    if (w <= 0) continue
    sum += w * w; slip += w * w * p.slip
    flat += w * w * (p.nx * (x - p.x) + p.ny * (y - p.y) + p.nz * (z - p.z))
  }
  // The plates may leave the figure as drawn by no more than this.
  const free = min(20 * plate, 1.5 + 4.5 * plate)
  const d = (sum > 0 ? max(bare - free, min(bare + free, flat / sum)) : bare) + groove
  if (rock < 0.02) return d
  // The ledges run out under the rims of the mitres. Treads break in plates, cliffs in upright flutes.
  const out = ledge(x, y, z, sum > 0 ? slip / sum : 0)
  return d + (bare - d) * 0.75 * steep * rock - rock * smooth(812, 760, y) * out
}
