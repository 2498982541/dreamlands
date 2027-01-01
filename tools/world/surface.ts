import { writeBinary } from '../bake/binary.ts'
import lands from '../../content/world/lands.json' with { type: 'json' }
import roads from '../../content/world/roads.json' with { type: 'json' }
import regions from '../../content/world/regions.json' with { type: 'json' }
import { road } from '../../src/terrain/lines.ts'
import { chartX, chartZ, clamp, pack, smooth } from '../../src/terrain/field.ts'
import { size, w, h, X, Z, roll, raster, polyline } from './grid.ts'
import { geology, locations } from './relief.ts'
import { erode } from './erosion.ts'
import { darkness, divide } from './rim.ts'
import { streams } from './water.ts'
import { finish } from './finish.ts'

function provinces() {
  const land = new Uint8Array(size)
  for (const [id, polygon] of lands.provinces as [number, number[]][]) {
    const mask = raster([polygon])
    for (let p = 0; p < size; p++) if (mask[p]) land[p] = id
  }
  const zones = new Uint8Array(size)
  for (let p = 0; p < size; p++) {
    const x = X(p % w), z = Z(Math.floor(p / w))
    const a = Math.round(roll(x, z, 407) * 31 + roll(x, z, 83) * 9)
    const b = Math.round(roll(z, x, 313) * 27 + roll(z, x, 65) * 8)
    const i = Math.max(0, Math.min(w - 1, p % w + a))
    const province = land[i + w * Math.max(0, Math.min(h - 1, Math.floor(p / w) + b))]
    zones[p] = province || (z < -2680 + b * 20 + 650 * roll(x,z,880) ? 1 : z > 7020 + a * 17 ? 6 : 0)
  }
  return zones
}

function regionField(dist: Float32Array, province: Uint8Array) {
  const rgba = new Uint8Array(size / 4)
  const areas = regions.areas as [string, number, number, string][]
  for (let j = 0; j < h; j += 4) for (let i = 0; i < w; i += 4) {
    const x = X(i) + 12, z = Z(j) + 12, p = (j * w / 4 + i), d = dist[(j + 2) * w + i + 2]
    const jitter = 56 * roll(x, z, 150) + 21 * roll(x, z, 75)
    let carved = smooth((-z - 2550 + jitter) / 370), sublime = smooth((-x - 14900 + jitter) / 395)
    let palette = province[(j + 2) * w + i + 2]
    const [kx, , kz] = locations.kadath
    if (palette === 21) palette = 1
    if (Math.hypot(x-kx, z-kz) < 1930 + 269 * roll(x,z,470) + jitter) palette = 21
    if (carved) sublime = 0
    for (const [id, radius, index, realm] of areas) {
      const [a, , b] = locations[id]
      const t = smooth((radius + 115 + jitter - Math.hypot(x - a, z - b)) / 230)
      if (t > .5) palette = index
      if (realm === 'carved') carved = Math.max(carved, t)
      if (realm === 'sublime') sublime = Math.max(sublime, t)
    }
    if (carved * sublime !== 0) throw Error('Three-way realm overlap')
    const metres = Math.round(d) + 32768
    rgba[p] = metres
    rgba[p + 1] = metres >> 8
    rgba[p + 2] = palette
    rgba[p + 3] = 128 + Math.round((sublime - carved) * 127)
  }
  return rgba
}

export function surface(out: string) {
  const zones = provinces(), rock = geology(zones), water = streams()
  console.timeLog('world', 'geology')
  const { y, area, to } = erode(rock, water)
  const excluded = finish(y, area, to, zones, rock, water)
  console.timeLog('world', 'deposits')
  const regions = regionField(rock.coast, zones)
  const distance = new Float32Array(size).fill(16)
  for (const line of Object.values(roads)) if (Array.isArray(line)) {
    const path = road(line)
    polyline(path, 2, 16, (p, d, i) => {
      if (d >= Math.abs(distance[p])) return
      const x = X(p % w) - chartX(path[i]), z = Z(Math.floor(p / w)) - chartZ(path[i+1])
      distance[p] = (x * (path[i+3]-path[i+1]) > z * (path[i+2]-path[i]) ? d : -d)
    })
  }
  const packed = new Uint8Array(size * 4), drainage = new Uint8Array(size)
  for (let p = 0; p < size; p++) {
    const i = p % w, j = Math.floor(p / w), z = Z(j), x = X(i)
    const palette = regions[(j >> 2) * w + (i >> 2) * 4 + 2]
    const coast = rock.coast[p], h = y[p]
    const dx = y[i < w - 1 ? p + 1 : p] - y[i ? p - 1 : p]
    const dz = y[Math.min(size - 1, p + w)] - y[Math.max(0, p - w)]
    const slope = Math.sqrt(dx * dx + dz * dz) / 16
    const bank = water.bank[p], rim = z - divide[i]
    // Ten steps per octave leaves room for a catchment the size of the chart.
    const logArea = Math.log2(area[p])
    drainage[p] = logArea * 10
    const runoff = clamp((logArea / 14 + .13) / (1 + slope * 2))
    const moisture = Math.max(smooth(1 - bank / 92), runoff, clamp(1 - coast / 40))
    const seam = roll(x, z, 106), snow = palette === 16 ? 662 : 883 - 446 * smooth((-z - 3810) / 2120)
    const sand = palette === 4 || palette === 12
    const barren = palette === 11 || palette === 13 || palette === 20
    let kind = 0
    // Snow collects below the wind-stripped lip and in the sheltered bowls.
    if (rim < 0 || rim < 220 && rim < 103 + 99 * seam + 46 * roll(z, x, 41)) kind = 5
    else if (coast < 0 || bank < 0) kind = 4
    else if (palette === 2 && h < 155 && z < -5740 + 170 * seam && slope < .31) kind = 2
    else if (palette === 17 && z > 9350 && x > 850 && x < 1950 && h > 45) kind = 5
    else if (h > snow + 86 * seam && slope < 2.24 && h < 3240 + 290 * seam && palette !== 20) kind = 3
    else if (slope > .64 || h > 410 || barren || z + 385 * seam + 754 * roll(z, x, 691) < -3520) kind = rock.hard[p] > 204 + 45 * seam || palette === 2 ? 5 : 1
    else if (sand || (coast < 27 && slope < .21 && seam > -.2)) kind = 2
    else if (palette === 3 || (palette === 16 && h > 98) || (seam + .54 * moisture + .43 * roll(x, z, 384) > .79 && palette !== 9 && palette !== 8)) kind = 6
    else if (moisture > .79 && bank < 85 || (palette === 10 && h < 43)) kind = 4
    // Bit 3 changes the last byte from strata angle to signed road distance.
    const road = distance[p] !== 16 && rim > 0 && coast > 0
    if (road) kind |= 8
    const contour = Math.atan2(dx, -dz) * 255 / Math.PI
    const strike = road ? Math.round(128 + 7.9 * distance[p]) : slope > .08 ? contour : rock.strata[p]
    pack(packed, p, h, kind, moisture, strike, !!excluded[p])
  }
  writeBinary(out + '/surface.bin', packed)
  writeBinary(out + '/regions.bin', regions)
  writeBinary(out + '/nightfall.bin', darkness(locations.kadath))
  writeBinary('build/world-drainage.bin', drainage)
  writeBinary('build/world-coast.bin', Int16Array.from(rock.coast, Math.round))
  return packed
}
