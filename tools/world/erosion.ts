import { h, w, step, X, Z, roll } from './grid.ts'
import { divide } from './rim.ts'
import type { Geology } from './relief.ts'
import type { Water } from './water.ts'
import { mix, smooth } from '../../src/terrain/field.ts'

function directions(width: number) {
  return [1, width, -1, -width, width + 1, width - 1, 1 - width, -width - 1]
}

// Priority flood with FIFO buckets at the precision of the packed DEM. Retain
// the spill paths so the next solve can also drain perfectly level ground.
export function flood(y: Float32Array, fixed: Uint8Array, width: number, protectedSites?: Uint8Array) {
  const n = y.length, dirs = directions(width), to = new Int16Array(n)
  const link = new Int32Array(n), order = new Int32Array(n)
  const head = new Int32Array(65536), tail = new Int32Array(65536)
  let count = 0
  function push(p: number, level: number) {
    if (head[level]) link[tail[level]] = p
    else head[level] = p
    tail[level] = p
  }
  for (let p = width + 1; p < n - width - 1; p++) {
    if (fixed[p]) continue
    for (const d of dirs) if (fixed[p + d] && y[p + d] <= y[p]) {
      to[p] = d
      push(p, Math.round(8 * y[p]) + 24000)
      break
    }
  }
  for (let k = 0; k < head.length; k++) for (let p = head[k]; p; p = link[p]) {
    order[count++] = p
    for (const d of dirs) {
      const q = p + d
      if (fixed[q] || to[q]) continue
      to[q] = -d
      const friction = protectedSites ? 0 : Math.imul(q ^ (q >>> 7), 0x9e3779b1) >>> 29
      const priority = Math.max(k + friction, Math.round(8 * y[q]) + 24000)
      // Mix breadth and depth first on equal spills, or an entire lake flat
      // drains along the eight axes of the queue.
      if (priority === k && Math.imul(q ^ (q >>> 13), 0x85ebca6b) > 750000000) {
        link[q] = link[p]
        link[p] = q
        if (tail[k] === p) tail[k] = q
      } else push(q, priority)
    }
  }
  // A town in a closed hollow needs a spillway below its foundation.
  if (protectedSites) for (let k = count - 1; k >= 0; k--) {
    const p = order[k], q = p + to[p]
    if (protectedSites[p]) {
      y[q] = Math.min(y[p], y[q])
      protectedSites[q] = 1
    }
  }
  for (let k = 0; k < count; k++) {
    const p = order[k]
    y[p] = Math.max(y[p], y[p + to[p]] + (protectedSites ? 0 : .001))
  }
  return to
}

// Variable flow resistance on individual links breaks the eight preferred
// directions on smooth slopes. Distances in the incision law stay metric.
export function receivers(y: Float32Array, fixed: Uint8Array, width: number, to: Int16Array,
  area: Uint32Array, order: Int32Array, donors: Uint8Array) {
  const dirs = directions(width)
  area.fill(1)
  let count = 0, active = 0
  for (let p = width; p < y.length - width; p++) {
    if (fixed[p]) continue
    active++
    let best = 0, offset = to[p]
    let bits = Math.imul(p ^ (p >>> 11), 0x85ebca6b)
    bits ^= bits >>> 16
    for (let k = 0; k < 8; k++) {
      const d = dirs[k], drop = (y[p] - y[p + d]) * (k < 4 ? 1 : .707107) * (1 + (bits & 15) * .031)
      bits >>>= 4
      if (drop > best) { best = drop; offset = d }
    }
    to[p] = offset
    donors[p + offset]++
  }
  for (let p = width; p < y.length - width; p++)
    if (!fixed[p] && !donors[p]) order[count++] = p
  for (let i = 0; i < count; i++) {
    const p = order[i], q = p + to[p]
    area[q] += area[p]
    if (!--donors[q] && !fixed[q]) order[count++] = q
  }
  if (count !== active) throw Error('Cycle in basin ' + (active - count))
  return count
}

function refine(y: Float32Array, width: number, p: number, dx: number, dz: number) {
  const i = Math.max(0, Math.min(width / 2 - 1.01, (p % width) * .5 - .25 + dx))
  const j = Math.max(0, Math.min(y.length * 2 / width - 1.01, Math.floor(p / width) * .5 - .25 + dz))
  const a = Math.floor(i) + Math.floor(j) * width / 2, b = a + width / 2
  return mix(mix(y[a], y[a + 1], i % 1), mix(y[b], y[b + 1], i % 1), j % 1)
}

function evolve(rock: Geology, water: Water, scale: number, passes: number, dt: number, parent?: Float32Array) {
  const width = w / scale, height = h / scale, n = width * height, cell = scale * step
  const y = new Float32Array(n), rhs = new Float32Array(n), rate = new Float32Array(n)
  const k = new Float32Array(n), talus = new Float32Array(n), fixed = new Uint8Array(n)
  for (let j = 0, p = 0; j < height; j++) for (let i = 0; i < width; i++, p++) {
    const a = i * scale + (scale >> 1), b = j * scale + (scale >> 1), q = b * w + a
    const rise = rock.rise[q], strength = rock.hard[q] / 255
    const coast = rock.coast[q], bank = water.bank[q]
    const rim = Z(b) - divide[a]
    const x = X(a), z = Z(b), drift = smooth(Math.min(coast, bank) / (6 * cell))
    const start = parent ? refine(parent, width, p, drift * .73 * roll(x, z, cell * 5.2),
      drift * .73 * roll(z, x, cell * 4.7)) : rise * (.58 + .14 * roll(x, z, 147) + .061 * roll(x, z, 49))
    y[p] = Math.max(.25, start, rise * .14)
    if (rim < cell || coast < 0 || bank <= Math.max(0, cell * .66 - water.radius[q])) {
      fixed[p] = 1
      y[p] = rim < cell ? rise : coast < 0 ? 0 : water.bed[q]
    } else {
      if (!i || !j || i === width - 1 || j === height - 1) fixed[p] = 1
      const apron = smooth(bank / 240)
      y[p] = mix(water.bed[q], y[p], apron)
      const lithology = 1.24 - .81 * strength
      k[p] = lithology * dt
      rate[p] = rise * (.105 + .023 * strength) * dt * (.15 + .85 * apron)
      talus[p] = cell * (.34 + 1.45 * strength + Math.min(2.2, rise / 840)) * (1 + .27 * roll(x, z, 93))
    }
  }
  const to = flood(y, fixed, width)
  const area = new Uint32Array(n), order = new Int32Array(n), donors = new Uint8Array(n)
  for (let pass = 0; pass < passes; pass++) {
    const count = receivers(y, fixed, width, to, area, order, donors)
    for (let p = width; p < n - width; p++) {
      if (fixed[p]) continue
      const laplace = y[p - width] + y[p + width] + y[p + 1] + y[p - 1] - 4 * y[p]
      const diffusion = (.034 + .09 * k[p] / dt) / (1 + .14 * Math.sqrt(area[p]))
      rhs[p] = y[p] + rate[p] + laplace * diffusion
    }
    // Braun & Willett, n=1, m=1/2. sqrt(area in m²) / link length
    // cancels the cell size. The receiver has already advanced to t + dt.
    for (let i = count - 1; i >= 0; i--) {
      const p = order[i], d = to[p], base = y[p + d]
      const length = Math.abs(d) === width || Math.abs(d) === 1 ? 1 : Math.SQRT2
      const drop = (rhs[p] - base) / (1 + k[p] * Math.sqrt(area[p]) / length)
      const limit = length * talus[p], t = drop / limit - .62
      y[p] = base + Math.max(.001, t > 0 ? limit * (1 - .1444 / (.38 + t)) : drop)
    }
  }
  console.timeLog('world', cell + 'm')
  return { y, area, to }
}

export function erode(rock: Geology, water: Water) {
  const coarse = evolve(rock, water, 4, 32, .76)
  const middle = evolve(rock, water, 2, 6, .23, coarse.y)
  return evolve(rock, water, 1, 3, .09, middle.y)
}
