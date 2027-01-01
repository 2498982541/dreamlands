import { readBinary } from '../../bake/binary.ts'
import assert from 'node:assert/strict'
import { globSync, readFileSync } from 'node:fs'
import relief from '../../../content/world/relief.json' with { type: 'json' }
import coast from '../../../content/world/coast.json' with { type: 'json' }
import waters from '../../../content/world/waters.json' with { type: 'json' }
import below from '../../../content/world/underworld.json' with { type: 'json' }
import towns from '../../../content/world/terraces.json' with { type: 'json' }
import placements from '../../../content/world/placements.json' with { type: 'json' }
import { chartX, chartZ, grids, kinds, mix, pageSize, read, type Atlas } from '../../../src/terrain/field.ts'
import { channel } from '../../../src/terrain/lines.ts'
import { column, distance, raster, row, segment, size, step, w, X, Z } from '../../world/grid.ts'
import { locations, peaks } from '../../world/relief.ts'
import { divide } from '../../world/rim.ts'

// Catchments and buildable terraces describe the survey before excavation.
const field = readBinary('build/world-raw/surface.bin')
const composed = readBinary('build/assets/world/surface.bin')
const night = readBinary('build/assets/world/nightfall.bin')
const shore = new Int16Array(readBinary('build/world-coast.bin').buffer)
const failures: string[] = []
const height = (p: number) => (field[p * 4] + 256 * field[p * 4 + 1]) / 8 - 3000
const absent = (p: number) => field[p * 4 + 2] >= 128
const sample = (x: number, z: number) => read(field, grids.surface, x, z, kinds)

function nightfall(x: number, z: number) {
  const { minX, minZ } = grids.surface
  const stride = w / 4
  const u = Math.max(0, Math.min(stride - 1, (x - minX) / 32 - .5))
  const v = (z - minZ) / 32 - .5, p = Math.floor(v) * stride + Math.floor(u)
  const line = (i: number) => mix(night[i], night[i + 1], u % 1)
  return mix(line(p), line(p + stride), v % 1) / 255
}

function boundary() {
  const resident = globSync('build/assets/world/{surface,moon,underworld,sunset,regions,nightfall}.bin').reduce((sum, path) => sum + readBinary(path).length, 0)
  console.log('All fields including nightfall', resident, 'bytes')
  assert.ok(resident <= 80000000)
  assert.equal(night.length, size / 16)
  const line = relief.nightfall
  assert.ok(chartX(line[0]) <= X(0) && chartX(line.at(-3)!) >= X(w - 1))
  let reach = 0, shortest = Infinity, minimum = Infinity, darkest = 0
  for (let i = 0; i < w; i++) {
    const j = row(divide[i])
    if (nightfall(X(i), divide[i]) !== 1) failures.push('Dusk on crest ' + X(i))
    for (let k = 0; k < (j >> 2); k++)
      if (night[k * (w / 4) + (i >> 2)] !== 255) failures.push('Daylight behind crest ' + X(i))
    for (let k = 0; k <= j; k++) if (!absent(k * w + i)) {
      reach = Math.max(reach, divide[i] - Z(k))
      shortest = Math.min(shortest, divide[i] - Z(k))
      break
    }
    for (let k = j - 1; k <= j + 1; k++) {
      const p = k * w + i
      if (absent(p)) failures.push('Rim gap ' + X(i))
      minimum = Math.min(minimum, height(p))
    }
  }
  console.log('Rim extensions', shortest, 'to', reach, 'm, lowest crossing', minimum, 'm')
  if (shortest < 1000 || reach > 2500 || minimum <= 0) failures.push('Rim extent or breach')
  for (const [id, [x, , z]] of Object.entries({ ...locations, 'bronze-gate': placements['bronze-gate'].position })) {
    const i = column(x), value = nightfall(x, z)
    const onRim = id === 'kadath'
    if (!onRim) darkest = Math.max(darkest, value)
    if (sample(x, z).excluded || (onRim ? value !== 1 || Math.abs(z - divide[i]) > step : value >= .5 || z < divide[i]))
      failures.push(id + ' nightfall ' + value)
  }
  console.log('Highest nightfall at a surface location outside Kadath', darkest)
  const authored = distance(Object.values(coast.land))
  let error = 0
  for (let p = 0; p < size; p++) {
    if (Math.abs(shore[p]) === 4) error = Math.max(error, Math.abs(authored[p]))
    if (Math.abs(authored[p]) === 4) error = Math.max(error, Math.abs(shore[p]))
  }
  console.log('Shore displacement ≤', Math.ceil(error), 'm')
  if (error > 250) failures.push('Coast ' + error)
}

function landmarks() {
  const depths = readBinary('build/assets/world/underworld.bin')
  for (const [x, z, summit] of below.thok)
    assert.equal(read(depths, grids.underworld, x, z, kinds).height, summit, 'Thok ' + x)
  let maximum = 0
  for (const [id, [level]] of peaks) {
    const [x, , z] = locations[id]
    if (sample(x, z).height !== level) failures.push(id + ' summit ' + sample(x, z).height)
  }
  for (const [id, [level, , radius]] of Object.entries(towns.terraces)) {
    const [x, , z] = id === 'bronze-gate' ? placements[id].position : locations[id]
    if (sample(x, z).height !== level) failures.push(id + ' terrace ' + sample(x, z).height)
    let slope = 0
    segment(x, z, x, z, radius, p => {
      for (const d of [-1, 1]) slope = Math.max(slope,
        Math.hypot(height(p + d) - height(p), height(p + w * d) - height(p)) / step)
    })
    maximum = Math.max(maximum, slope)
    if (slope >= Math.tan(Math.PI / 15)) failures.push(id + ' grade ' + slope)
  }
  console.log(peaks.length, 'peaks,', below.thok.length, 'needles of Thok,', Object.keys(towns.terraces).length,
    'terraces, steepest', Math.atan(maximum) * 180 / Math.PI, 'degrees')
}

// Every difference in the published survey must come from the winning
// metre sample, including coarse exclusions for the same owner.
function checkPatches() {
  const {tiles}:Atlas=JSON.parse(readFileSync('build/assets/world/atlas.json','utf8'))
  const expected=Buffer.from(field)
  for(const [n,{frame,i,j}] of tiles.entries()) {
    if(frame!=='surface') continue
    const page=readBinary('build/assets/world/page-'+n+'.bin')
    for(let z=step/2;z<pageSize;z+=step) for(let x=step/2;x<pageSize;x+=step) {
      const p=row(j*pageSize+z)*w+column(i*pageSize+x)
      if(absent(p)) continue
      const k=4*(z*pageSize+x)
      if(page.readUInt16LE(k)!==0xffff) page.copy(expected,4*p,k,k+3)
      if(page[k+2]&128) {
        expected[4*p+2]=(page[k+2]&112)|15
        expected[4*p+3]=page[k+3]
      }
    }
  }
  assert.ok(expected.equals(composed),'Published terrain diverges from the metre pages')
}

function rivers(field: Uint8Array) {
  for (const { name, line } of waters.rivers) {
    const path = channel(line)
    let rise = 0, headroom = Infinity
    for (let i = 0; i + 3 < path.length; i += 3) {
      rise = Math.max(rise, path[i + 5] - path[i + 2])
      const x = chartX(path[i]), z = chartZ(path[i + 1])
      const dx = chartX(path[i + 3]) - x, dz = chartZ(path[i + 4]) - z
      const n = Math.ceil(Math.hypot(dx, dz) / 2)
      for (let k = 0; k <= n; k++) {
        const t = k / n, water = path[i + 2] + t * (path[i + 5] - path[i + 2])
        headroom = Math.min(headroom, water - read(field,grids.surface,x+dx*t,z+dz*t,kinds).height)
      }
    }
    const end = name === 'Yath Canal' ? 0 : path.length - 3
    const sea = shore[row(chartZ(path[end + 1])) * w + column(chartX(path[end]))]
    if (rise || headroom <= 0 || path[end + 2] !== 0 || sea >= 0)
      failures.push(name + ' rise ' + rise + ' clearance ' + headroom + ' estuary ' + sea)
  }
  console.log(waters.rivers.length, 'water profiles at ≤2 m spacing')
}

// Independently traverse the packed field uphill from sea, chart boundaries
// and lakes. Equal-height cells are reachable only if the flat has a spill.
function drainage() {
  const dirs = [1, -1, w, -w, w + 1, w - 1, 1 - w, -1 - w]
  const seen = raster(waters.lakes.map(lake => lake.ring))
  const queue = new Int32Array(size)
  let tail = 0
  for (let p = 0; p < size; p++) {
    const i = p % w
    if (!seen[p] && !absent(p) && (shore[p] > 0 || height(p) >= 0) && i && i < w - 1 && p >= w && p < size - w) continue
    seen[p] = 1
    queue[tail++] = p
  }
  for (let k = 0; k < tail; k++) {
    const p = queue[k]
    for (const d of dirs) {
      const q = p + d
      if (q < 0 || q >= size || seen[q] || height(q) < height(p) && !absent(p)) continue
      seen[q] = 1
      queue[tail++] = q
    }
  }
  console.log('Closed cells', size - tail)
  if (tail !== size) {
    const p = seen.indexOf(0)
    failures.push('Sink near ' + X(p % w) + ', ' + Z(Math.floor(p / w)))
  }
  const rain = readBinary('build/world-drainage.bin')
  const bins = Array.from({ length: Math.ceil(Math.log2(size)) }, () => ({ count: 0, slopes: 0 }))
  for (let p = w + 1; p < size - w - 1; p++) {
    const bin = Math.floor(rain[p] / 10)
    if (bin < 6 || p % w === 0 || p % w === w - 1 || height(p) <= 0 || shore[p] < 0 || Z(Math.floor(p / w)) <= divide[p % w]) continue
    let steepest = 0
    for (let k = 0; k < dirs.length; k++)
      steepest = Math.max(steepest, (height(p) - height(p + dirs[k])) / (k < 4 ? step : step * Math.SQRT2))
    bins[bin].count++
    bins[bin].slopes += steepest
  }
  // Equal weight per octave above the 4096 m² channel head, including flats.
  let n = 0, x = 0, y = 0, xx = 0, xy = 0
  for (const [i, { count, slopes }] of bins.entries()) if (count >= 100) {
    const v = Math.log2(slopes / count)
    n++; x += i; y += v; xx += i * i; xy += i * v
    console.log('area', 64 * 2 ** i, 'm², cells', count, 'mean slope', (slopes / count).toFixed(4))
  }
  const exponent = (n * xy - x * y) / (n * xx - x * x)
  console.log('Slope–area exponent', exponent)
  if (!(exponent >= -.6 && exponent <= -.35)) failures.push('Exponent ' + exponent)
}

boundary()
landmarks()
checkPatches()
rivers(field)
rivers(composed)
drainage()
assert.deepEqual(failures, [])
