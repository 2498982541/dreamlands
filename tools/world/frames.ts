import catalog from '../../docs/world/locations.json' with { type: 'json' }
import { mapToFrame } from '../../src/core/coordinates.ts'
import below from '../../content/world/underworld.json' with { type: 'json' }
import { grids, mix, pack, smooth, type Land } from '../../src/terrain/field.ts'
import { random } from '../../src/core/random.ts'
import { inside, roll } from './grid.ts'

const tower = catalog.locations.find(l => l.id === 'koth')!
const [kothX, , kothZ] = mapToFrame('underworld', tower.u!, tower.v!)
const rng = random('far side')
const impacts = Array.from({ length: 92 }, () => [
  (rng() - .5) * 8192, (rng() - .65) * 6100, 87 + 625 * rng() ** 3,
])

function moon(x: number, z: number, fault: number, breccia: number) {
  const tide = z - 324 + 244 * fault + 96 * breccia + 128 * Math.sin(x / 410)
  let y = -tide * .13 + 102 * smooth((-tide - 410) / 260)
  for (const [u, v, radius] of impacts) {
    const d = ((x - u) ** 2 + (z - v) ** 2) / (radius * radius)
    if (d > 2.56) continue
    const r = Math.sqrt(d) + .077 * breccia
    const bowl = smooth((1 - r) / .42), ejecta = smooth((1.6 - r) / .6)
    y += radius * (.16 * ejecta - .43 * bowl + .076 * smooth(1 - r * 4))
  }
  const beach = mix(y, 12, smooth((312 - Math.hypot(x, z)) / 195))
  return mix(beach, 80, smooth((342 - Math.hypot(x - 780, z + 620)) / 208))
}

function ground(frame: Land, x: number, z: number) {
  const a = roll(x, z, 417), b = roll(x, z, 172), c = roll(x, z, 73)
  const dx = x + 28 * b, dz = z + 26 * c
  if (frame === 'moon') return moon(x, z, a, b)
  if (frame === 'sunset') {
    const bank = 50 - z * .22 + 35 * a + 12 * b - 80 * smooth(1 - Math.abs(dx - 314) / 150)
    return mix(bank, 60, smooth((230 - Math.hypot(x, z)) / 134))
  }
  const cliff = inside(dx + 68 * a, dz + 61 * b, below.pnath)
  let y = cliff ? below.floor + a * 11 + b * 6 + c * 4 : 177 + a * 89 + b * 26 + c * 15
  for (const [u, v, top] of below.thok) {
    const drift = smooth((Math.hypot(x - u, z - v) - 46) / 207)
    const d = Math.hypot(x - u + drift * 42 * c, z - v + drift * 26 * c)
    const r = (d - 46) / (369 + 120 * b)
    const spike = (1 - smooth(r)) ** 3.6
    if (r < 1) y = mix(y, Math.max(y, 85 + (top - 85) * spike), smooth((1 - r) / .31))
  }
  const [u, v, summit] = below.flaunth
  const r = Math.hypot(dx - u, dz - v)
  if (r < 810) y = Math.max(y, summit * (1 - Math.max(0, r - 86) / 724) - 92 * smooth((86 - r) / 55))
  for (const [u, v, w, h] of [below.sea, below.lake])
    y = mix(y, -110, smooth((1.14 - Math.hypot((dx - u) / w, (dz - v) / h)) / .36))
  return mix(y, 173, smooth((132 - Math.hypot(x - kothX, z - kothZ)) / 68))
}

export function minor(frame: Exclude<Land, 'surface'>) {
  const { minX, minZ, step, width, height } = grids[frame]
  const data = new Uint8Array(4 * width * height)
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
    const x = minX + (i + .5) * step, z = minZ + (j + .5) * step, y = ground(frame, x, z)
    const floor = y < -2500
    const kind = frame === 'moon' ? y > 300 ? 1 : 3 : frame === 'sunset' ? 0 : floor && roll(x, z, 94) > -.32 ? 2 : 1
    pack(data, j * width + i, y, kind, y < 0 && !floor ? 1 : 0, roll(x, z, 326) * 126)
  }
  return data
}
