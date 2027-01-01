import terraces from '../../content/world/terraces.json' with { type: 'json' }
import placements from '../../content/world/placements.json' with { type: 'json' }
import { clamp, mix, smooth } from '../../src/terrain/field.ts'
import { size, w, X, Z, roll, segment, row, column } from './grid.ts'
import { locations, peaks, type Geology } from './relief.ts'
import { divide, precipice } from './rim.ts'
import { floor, type Water } from './water.ts'
import { flood, receivers } from './erosion.ts'

function foundations(y: Float32Array, water: Water, coast: Float32Array) {
  const protectedSites = new Uint8Array(size)
  for (const [id, [a, b, end, width]] of Object.entries(terraces.approaches)) {
    const [x, , z] = locations[id]
    const [level] = terraces.terraces[id as keyof typeof terraces.approaches]
    segment(x, z, a, b, width, (p, d, t) => {
      const ledge = Math.max(.25, mix(level, end, smooth(t)) - .022 * d)
      const rock = smooth(water.bank[p] / 54) * smooth(coast[p] / (id === 'dylath-leen' ? 4 : 54))
      y[p] = mix(y[p], ledge, rock * smooth((width - d) / (.83 * width)))
    })
  }
  for (const [id, [level, feather, radius]] of Object.entries(terraces.terraces)) {
    const [x, , z] = id === 'bronze-gate' ? placements[id].position : locations[id]

    segment(x, z, x, z, feather, (q, d) => {
      const bed = level - .028 * Math.max(0, d - (id === 'dylath-leen' ? 24 : 12))
      if (d <= radius + 10) protectedSites[q] = 1
      const weight = smooth((feather - d) / (feather - radius - 13))
      const edge = water.lake[q] ? 1 : smooth(water.bank[q] / Math.max(1, d - radius - 12) * 1.65)
      y[q] = mix(y[q], bed, weight * edge)
    })
  }
  return protectedSites
}

function summits(y: Float32Array, water: Water, coast: Float32Array) {
  for (const [id, [top, r]] of peaks) {
    const [a, , b] = locations[id]
    const kadath = id === 'kadath', cone = id === 'ngranek'
    const centre = y[row(b) * w + column(a)]
    segment(a, b, a, b, r, (p, d) => {
      if (water.bank[p] <= 0 || coast[p] < 0) return
      const x = X(p % w), z = Z(Math.floor(p / w))
      const rib = roll(x, z, 219) + .43 * roll(x, z, 79) + .18 * roll(x, z, 31)
      const t = d / r, weight = smooth(1 - t)
      const shoulder = top * clamp(1 - t * (1 + .094 * rib))
      let level = y[p] + (top - centre) * weight
      if (kadath) {
        const angle = Math.atan2(z - b, x - a) + .09 * t + .035 * rib
        const fin = Math.pow(.5 + .5 * Math.cos(11 * angle + 1.6 * Math.sin(4 * angle)), 2)
        const steps = Math.max(0, Math.cos(23 * angle + 1.7 * rib))
        const wall = .5 + .078 * rib + .24 * fin + .073 * steps
        const tower = smooth((.23 - t + .052 * rib + .054 * fin) / .096)
        const flank = top * (wall + .12 - .54 * t + .036 * rib)
        level = mix(level, mix(flank, top, tower), smooth((1 - t) * 2.1))
      } else if (cone) {
        const scar = smooth((z - b - 137 - 46 * rib) / 96) * smooth((468 - Math.abs(x - a)) / 218)
        level = mix(level, shoulder * (1 - .79 * scar), smooth((1 - t) * 3) * .89)
      }
      const crown = kadath ? 142 : 12
      const cap = top - Math.max(0, d - crown) * .27 * top / r
      const shape = mix(top, Math.min(level, cap), smooth((d - crown) / (r * .102)))
      y[p] = mix(y[p], shape, smooth(water.bank[p] / 80) * smooth(coast[p] / 16))
    })
  }
}

function deposit(y: Float32Array, area: Uint32Array, to: Int16Array, water: Water) {
  const spread = new Float32Array(size)
  for (let p = w * 16; p < size - w * 16; p++) {
    if (p % w < 16 || p % w >= w - 16) continue
    if (area[p] < 370 || !to[p] || water.bank[p] < 0) continue
    const slope = (y[p] - y[p + to[p]]) / 8
    if (slope > .22) continue
    const r = Math.min(14, Math.floor(Math.sqrt(area[p]) * .19))
    const height = Math.min(6, 37 * (.22 - slope)) * r / 14
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      if (i * i + j * j > r * r) continue
      const q = p + j * w + i
      const fill = y[p] + height * (1 - (i * i + j * j) / (r * r))
      spread[q] = Math.max(spread[q], fill - y[q])
    }
  }
  for (let p = 0; p < size; p++) if (water.bank[p] > 0 && to[p]) {
    const d = water.bank[p]
    const flat = water.bed[p] + Math.min(2, .062 * d)
    const fan = y[p] + Math.min(6, spread[p])
    const plain = water.lake[p] ? 145 : 84 + 54 * roll(X(p % w), Z(Math.floor(p / w)), 253)
    y[p] = mix(flat, fan, smooth((d - 7) / plain))
  }
}

// A glacier cuts across a drainage line as well as down it. The parabolic
// envelope widens below confluences and leaves sharp divides between heads.
function glaciers(y: Float32Array, area: Uint32Array, end: number) {
  const ice = y.slice(0, end + w * 16)
  for (let p = w * 16; p < end; p++) {
    if (area[p] < 130 || y[p] < 142 || Z(Math.floor(p / w)) - divide[p % w] < 90) continue
    const r = Math.min(12, 3 + Math.floor(Math.log2(area[p] / 130)))
    if (p % w < 16 || p % w >= w - 16) continue
    const bowl = smooth((y[p] - 240) / 348) * (1 - smooth((area[p] - 240) / 500))
    const radius = r + Math.floor(4 * bowl)
    for (let j = -radius; j <= radius; j++) for (let i = -radius; i <= radius; i++) {
      const q = p + w * j + i, t = (i * i + j * j) / (radius * radius)
      if (t >= 1) continue
      const bed = y[p] - 16 * bowl + radius * 6 * t
      ice[q] = Math.min(ice[q], mix(y[q], bed, .73 * smooth((1 - t) * 1.6)))
    }
  }
  y.set(ice.subarray(0, end))
}

function weather(y: Float32Array, province: Uint8Array, rock: Geology, water: Water, area: Uint32Array) {
  glaciers(y, area, row(-3650) * w)
  for (let p = w + 1; p < size - w - 1; p++) {
    const x = X(p % w), z = Z(Math.floor(p / w)), zone = province[p]
    const c = rock.coast[p], h = y[p], strength = rock.hard[p] / 255
    if (c < 0 || z < divide[p % w] || water.bank[p] < 0) continue
    const grain = roll(x, z, 28), frost = roll(z, x, 83)
    const slab = rock.plateau[p]
    let level = h
    if (slab > 0) {
      const grooves = roll(x + z * .4, z - x * .4, 156)
      const tor = smooth((frost + grain * .39 - .34) * 2.6)
      const pan = smooth((grooves - .18) * 3)
      const flutes = roll(.92 * x + .39 * z, -.063 * x + .15 * z, 31)
      const cap = slab + (1 - pan) * (11 + 23 * tor + 3.6 * flutes + 5 * grooves)
      level = mix(h, Math.max(cap, h * .79), smooth(slab / 285))
    } else if ((zone === 4 || zone === 12) && h < 235) {
      const wave = .067 * (x * .83 + z * .56 + 62 * roll(x, z, 183) + 11 * frost)
      level += (zone === 4 ? 7 : 4) * (1 + .72 * Math.sin(wave) + .22 * Math.sin(2 * wave)) * smooth(c / 126)
    }
    if (zone === 2 && z < -5750 && h < 190) {
      const outcrop = smooth((.75 * grain + frost - .68) * 3)
      level += 31 * outcrop + 1.6 * Math.sin(.102 * (z + x * .23 + frost * 19))
    }
    if (zone === 17 && z > 9370) {
      const vent = smooth((z - 9370) / 145) * smooth((2030 - x) / 180)
      level += vent * (6 * Math.abs(frost) + 22 * smooth((grain + frost - .75) * 3))
    }
    const phase = h * .25 + .009 * x + .017 * z + frost
    const ledge = Math.sin(phase) * 2.1 + grain * 1.16
    const debris = (zone === 13 || zone === 2 || zone === 11) ? 2.6 * smooth((grain - .25) * 2) : 0
    if (c < 115 && x < -7900 && x > -10200 && zone === 18) {
      const faces = .6 * Math.abs(frost) + .48 * Math.abs(roll(z, x, 45))
      level += 86 * faces * smooth((115 - c) / 60) * smooth(c / 42)
    }
    if (c < 94 && Math.abs(x + 736) < 820 && z > 4110) {
      const sill = Math.floor((x + z * .35) / 21)
      const pillar = 37 + 18 * Math.sin(sill * 3.8) + 17 * frost
      level += pillar * smooth(c / 14) * smooth((94 - c) / 65) * smooth(water.bank[p] / 48)
    }
    level += smooth(h / 146) * (strength * ledge + debris)
    y[p] = Math.max(.25, mix(h, level, smooth(water.bank[p] / 73)))
  }
}

export function finish(y: Float32Array, area: Uint32Array, to: Int16Array, province: Uint8Array, rock: Geology, water: Water) {
  deposit(y, area, to, water)
  weather(y, province, rock, water, area)
  summits(y, water, rock.coast)
  // Leave a wave-cut platform between the shallow shelf and tall sea cliffs.
  for (let p = 0; p < size; p++) {
    const c = rock.coast[p]
    if (c > 0 && c < 36 && water.bank[p] > 0 && y[p] > .78 * c)
      y[p] = mix(.78 * c, y[p], smooth((c - 16) / 20))
  }
  floor(y, rock.coast)
  // The harbour opens between the two arms of a crystal promontory.
  segment(-9088, 8688, -9003, 8837, 97, (p, d, t) => {
    if (rock.coast[p] > 0) y[p] = mix(y[p], 8 - 7 * t, smooth(1 - d / 97))
  })
  const sites = foundations(y, water, rock.coast)
  const excluded = new Uint8Array(size), fixed = new Uint8Array(size)
  precipice(y, excluded)
  for (let p = 0; p < size; p++) {
    const i = p % w
    fixed[p] = +(excluded[p] || rock.coast[p] < 0 && y[p] < 0 || !!(water.lake[p] && water.bank[p] < 0 && y[p] < 38)
      || i === 0 || i === w - 1 || p >= size - w)
    y[p] = Math.round(8 * y[p]) / 8
  }
  const final = flood(y, fixed, w, sites)
  receivers(y, fixed, w, final, area, new Int32Array(size), new Uint8Array(size))
  return excluded
}
