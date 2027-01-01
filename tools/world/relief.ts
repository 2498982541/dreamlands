import relief from '../../content/world/relief.json' with { type: 'json' }
import places from '../../docs/world/locations.json' with { type: 'json' }
import { mapToFrame } from '../../src/core/coordinates.ts'
import { chartX, chartZ, clamp, mix, smooth } from '../../src/terrain/field.ts'
import { size, w, h, X, Z, roll, distance, segment, polyline } from './grid.ts'
import { divide } from './rim.ts'
import { shoreline } from './water.ts'

export const locations = Object.fromEntries(places.locations.filter(l => l.layer === 'surface')
  .map(l => [l.id, mapToFrame('surface', l.u!, l.v!)]))
export const peaks = Object.entries(relief.peaks) as [string, [number, number, string]][]
export type Geology = ReturnType<typeof geology>

function folds() {
  const stress = new Float32Array(size), strike = new Uint8Array(size), stone = new Uint8Array(size)
  for (const { line, width, kind } of [{ line: relief.nightfall, width: 1320, kind: 'ice' }, ...relief.ridges]) {
    polyline(line, 3, width * 1.45, (p, d, i, t) => {
      const rise = mix(line[i + 2], line[i + 5], t)
      const scale = .58 + .8 * clamp(rise / width)
      const pressure = rise * smooth(1 - d / (width * scale))
      if (pressure <= stress[p]) return
      stress[p] = pressure
      strike[p] = Math.atan2(line[i + 4] - line[i + 1], line[i + 3] - line[i]) * 255 / Math.PI
      stone[p] = kind === 'fold' ? 82 : kind === 'basalt' ? 240 : 173
    })
  }
  return { stress, strike, stone }
}

export function geology(province: Uint8Array) {
  const coast = shoreline(), rise = new Float32Array(size), strata = new Uint8Array(size)
  const hard = new Uint8Array(size), plateau = new Float32Array(size)
  const { stress, strike, stone } = folds()
  for (let j = 0, p = 0; j < h; j++) for (let i = 0; i < w; i++, p++) {
    const x = X(i), z = Z(j), c = coast[p]
    if (c < 0 || z < divide[i] - 40) continue
    const land = province[p], fault = roll(x, z, 453), seam = roll(x, z, 123)
    const u = i + Math.round(fault * 27 + seam * 9 + 3 * roll(x, z, 51))
    const v = Math.min(h - 1, j + Math.round(roll(z, x, 332) * 22 + roll(z, x, 109) * 8))
    const q = Math.min(w - 1, Math.max(0, u)) + w * v
    const base = roll(x, z, 1571)
    const plain = land === 9 || land === 10 || land === 4 || land === 14
    const block = smooth(.47 + .8 * base + .44 * fault + .1 * seam)
    const hills = ((plain ? 37 : 66) + (plain ? 57 : 128) * block)
      * (1 + .33 * fault + .18 * seam + .27 * base)
    const range = stress[q] * (.94 + .27 * roll(z, x, 702) + .26 * seam)
    const abrupt = smooth(.24 + .97 * fault + .35 * base)
    const cliff = land === 2 || land === 18 || z < -3100 + 690 * base + 250 * fault ? .85 : abrupt
    const lift = mix(hills, Math.max(hills, range), smooth(range / 210))
    rise[p] = (lift + cliff * smooth(1 - c / 240) * 97) * smooth(c / (352 - cliff * 299))
    hard[p] = Math.min(250, 23 + stone[q] * smooth(range / 310) + 47 * block + cliff * 75 * smooth(1 - c / 122))
    strata[p] = strike[q] + fault * 25 + seam * 11
  }
  for (const { height, ring, feather } of relief.plateaux) {
    const d = distance([ring])
    for (let p = 0; p < size; p++) if (d[p] > -236) {
      const x = X(p % w), z = Z(Math.floor(p / w))
      const edge = d[p] + roll(x, z, 180) * 113 + roll(z, x, 66) * 53 + roll(x, z, 31) * 20
      const weight = smooth(edge / feather)
      plateau[p] = height * weight
      rise[p] = mix(rise[p], Math.max(height, rise[p]), weight)
      hard[p] = mix(hard[p], 218, weight)
    }
  }
  for (const [id, [top, r, kind]] of peaks) {
    const [a, , b] = locations[id]
    segment(a, b, a, b, r * 1.22, (p, d) => {
      const x = X(p % w), z = Z(Math.floor(p / w))
      const radius = r * (1 + .13 * roll(x, z, r * .39) + .065 * roll(x, z, 124))
      const weight = smooth(1 - d / radius)
      if (rise[p] < top * weight) {
        rise[p] = top * weight
        hard[p] = kind === 'fold' ? 118 : kind === 'basalt' ? 232 : 196
      }
    })
  }
  const arc = relief.sentinels.flat()
  polyline(arc, 2, 595, (p, d) => {
    rise[p] = Math.max(rise[p], 355 * smooth(1 - d / 595))
  })
  for (const [i, [u, v]] of relief.sentinels.entries()) {
    const x = chartX(u), z = chartZ(v)
    segment(x, z, x, z, 370, (p, d) => {
      rise[p] = Math.max(rise[p], (991 + 147 * Math.sin(i * 4)) * smooth(1 - d / 339))
      hard[p] = 246
    })
  }
  segment(300, -4440, 390, -5675, 332, (p, d, t) => {
    rise[p] = mix(rise[p], 21 + t * 131, smooth(1 - d / 332))
  })
  return { rise, hard, strata, plateau, coast }
}
