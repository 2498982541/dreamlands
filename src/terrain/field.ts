import { field } from '../core/coordinates.ts'
import type { Sample } from './index.ts'
import type { FrameId } from '../core/frames.ts'
import type { Ground } from '../core/site.ts'
import { ramp } from '../routes/threshold/way.ts'
import coast from '../../content/world/coast.json' with { type: 'json' }

export const grids = {
  surface: field,
  underworld: { minX: -6144, minZ: -4096, width: 384, height: 256, step: 32 },
  moon: { minX: -4096, minZ: -4096, width: 256, height: 256, step: 32 },
  sunset: { minX: -2048, minZ: -2048, width: 128, height: 128, step: 32 },
}
export type Land = keyof typeof grids
export type Grid = typeof field
export const kinds = ['meadow', 'stone', 'sand', 'snow', 'silt', 'basalt', 'forest', 'road']
export interface Tile { frame: Land; i: number; j: number }
export interface Atlas { tiles: Tile[]; owners: string[]; kinds: string[] }
export const chartX = (x: number) => (x - 1000) * 16
export const chartZ = (y: number) => (y - 719) * 16
export const clamp = (x: number) => Math.max(0, Math.min(1, x))
export const mix = (a: number, b: number, t: number) => a + t * (b - a)
export function smooth(x: number) {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}

export function brink(z: number) {
  const b = coast.brink
  return b.x + (z - b.z) ** 2 / (2 * b.radius)
}

// RGBA8 nearest. Height in eighths of a metre, signed around a -3 km datum.
// Base texel (0,0) is at min + step/2. Patch samples lie on whole metres.
export function pack(data: Uint8Array, i: number, height: number, kind: number,
  wet: number, strata: number, excluded = false) {
  const h = Math.round((height + 3000) * 8)
  if (h < 0 || h > 65535 || !Number.isFinite(height)) throw Error('Elevation out of range ' + height)
  data[i * 4] = h
  data[i * 4 + 1] = h >> 8
  data[i * 4 + 2] = kind + Math.round(7 * clamp(wet)) * 16 + (excluded ? 128 : 0)
  data[i * 4 + 3] = strata
}

// The grid diagonal joins NE to SW, also for subdivisions of an 8 m sample.
export function triangle(a: number, b: number, c: number, d: number, x: number, z: number) {
  return x + z <= 1 ? a + (b - a) * x + (c - a) * z : d + (c - d) * (1 - x) + (b - d) * (1 - z)
}

export function read(data: Uint8Array, grid: Grid, x: number, z: number, names: string[]): Ground {
  const { width: w, height: h, step } = grid
  const u = Math.min(w - 1, Math.max(0, (x - grid.minX) / step - .5))
  const v = Math.min(h - 1, Math.max(0, (z - grid.minZ) / step - .5))
  const a = Math.min(w - 2, Math.floor(u)), b = Math.min(h - 2, Math.floor(v))
  const p = b * w + a
  const y = (k: number) => (data[4 * k] + 256 * data[4 * k + 1]) / 8 - 3000
  const height = triangle(y(p), y(p + 1), y(p + w), y(p + w + 1), u - a, v - b)
  const code = data[(Math.round(v) * w + Math.round(u)) * 4 + 2]
  let road = false
  if ((code & 8) && (code & 15)!==15) {
    const lane = (i: number) => data[i*4+3] - 128
    if ([p,p+1,p+w,p+w+1].every(i => data[i*4+2] & 8)) {
      const d = mix(mix(lane(p),lane(p+1),u-a),mix(lane(p+w),lane(p+w+1),u-a),v-b)
      road = Math.abs(d) < 3.25 * 7.9
    }
  }
  return { height, ground: names[road ? 7 : (code & 15)===15 ? 5 : code & 7], wetness: ((code >> 4) & 7) / 7, excluded: code >= 128 }
}

export const estuary = { x:256, z:768, step:4, size:400 }
export const pageSize = 128
export const pageBytes = pageSize ** 2 * 4
export const pageKey = (frame: FrameId, i: number, j: number) => frame + '/' + i + '/' + j
export type Base = Record<Land, Uint8Array>
export interface Pages {
  at(frame: Land, x: number, z: number): number
  data: Uint8Array
  active: Uint32Array
  kinds: string[]
  estuary?: Uint8Array
}

export function outside(g: Grid, x: number, z: number) {
  return x < g.minX || z < g.minZ || x >= g.minX + g.width * g.step || z >= g.minZ + g.height * g.step
}

function elevation(data: Uint8Array, p: number) {
  return (data[p] + 256 * data[p + 1]) / 8 - 3000
}

// A quadratic B-spline over the wet band rounds the quantised shoreline.
// Evaluate on the same one-metre vertices as the innermost ring.
function bank(bytes: Uint8Array, grid: Grid, x: number, z: number) {
  const { minX, minZ, step, width, height } = grid
  const u = (x - minX) / step, v = (z - minZ) / step
  const i = Math.floor(u), j = Math.floor(v)
  const a = u - i, b = v - j
  let y = 0
  for (let k = -1; k <= 1; k++) {
    const row = Math.min(height - 1, Math.max(0, j + k))
    const p = 4 * (row * width + i)
    const left = elevation(bytes, p - (i > 0 ? 4 : 0))
    const right = elevation(bytes, p + (i < width - 1 ? 4 : 0))
    const value = left * .5 * (1 - a) ** 2 + elevation(bytes, p) * (.5 + a - a * a) + right * .5 * a * a
    y += value * (k < 0 ? .5 * (1 - b) ** 2 : k > 0 ? .5 * b * b : .5 + b - b * b)
  }
  return y
}

export function nightAt(field: Uint8Array, x: number, z: number) {
  const w = grids.surface.width / 4
  const u = Math.max(0, Math.min(w - 1, (x - grids.surface.minX) / 32 - .5))
  const v = Math.max(0, Math.min(field.length / w - 1, (z - grids.surface.minZ) / 32 - .5))
  const i = Math.min(w - 2, Math.floor(u)), j = Math.min(field.length / w - 2, Math.floor(v)), k = j * w + i
  return mix(mix(field[k], field[k + 1], u - i), mix(field[k + w], field[k + w + 1], u - i), v - j) / 255
}

const empty: Sample = { height: -Infinity, normal: [0, 1, 0], hasGround: false, ground: 'void', wetness: 0, excluded: false, nightfall: 0 }

export function sampler(base: Base, night: Uint8Array, pages?: Pages) {
  function coast(x:number,z:number) {
    const i=Math.round((x-estuary.x)/estuary.step), j=Math.round((z-estuary.z)/estuary.step)
    return i<0 || j<0 || i>=estuary.size || j>=estuary.size ? -1 : 4*(j*estuary.size+i)
  }

  function vertex(frame: Land, x: number, z: number) {
    const g = grids[frame], bytes = base[frame]
    const p = pages ? pages.at(frame, x, z) : -1
    if (pages && p >= 0 && (pages.data[p] !== 255 || pages.data[p + 1] !== 255)) return elevation(pages.data, p)
    if (p<0 && frame==='surface' && pages?.estuary) {
      const k=coast(x,z)
      if (k>=0) return elevation(pages.estuary,k)
    }
    const { height: y, wetness } = read(bytes, g, x, z, kinds)
    const weight = smooth((y + 24) / 12) * Math.max(smooth((24 - y) / 12), smooth((wetness - .5) * 3))
    if (!weight || outside(g, x, z)) return y
    return mix(y, bank(bytes, g, x, z), weight)
  }

  function ground(frame:Land,x:number,z:number) {
    const g = grids[frame]
    if (outside(g,x,z) || frame==='surface' && x<brink(z)) return
    const b = read(base[frame],g,x,z,kinds)
    if (b.excluded) return
    if (pages) {
      let p = pages.at(frame, Math.round(x), Math.round(z)), data = pages.data
      if (p<0 && frame==='surface' && pages.estuary) {
        p=coast(x,z)
        data=pages.estuary
      }
      if (p >= 0) {
        const code = data[p + 2], owner = data[p + 3]
        b.wetness = ((code >> 4) & 7) / 7
        b.ground = pages.kinds[code & 15]
        b.excluded = code >= 128 && !!(pages.active[owner >> 5] & (1 << (owner & 31)))
      }
    }
    return b
  }

  // Terrain rays recur while listening or looking around. Reuse exact
  // intersections only outside streamed pages, where the field is immutable.
  const xs=new Float64Array(2048).fill(NaN), zs=new Float64Array(2048), ys=new Float64Array(2048)
  function height(frame:FrameId,x:number,z:number) {
    if (frame==='void' || frame==='threshold') return sample(frame,x,z).height
    // Off the blended shoreline the one-metre triangles subdivide the same
    // base triangle. All four texels must be dry high ground or deep water.
    const px = Math.floor(x), pz = Math.floor(z)
    const mask = pageSize-1
    const bare = !pages || (!pages.estuary || coast(px,pz)<0 && coast(px+1,pz+1)<0) && (px & mask)!==mask && (pz & mask)!==mask && pages.at(frame,px,pz)<0
    if (bare && frame==='surface') {
      const i=(px*191+pz*997)&2047
      if (xs[i]===x && zs[i]===z) return ys[i]
      xs[i]=x
      zs[i]=z
      return ys[i]=resolve(frame,x,z,true)
    }
    return resolve(frame,x,z,bare)
  }

  function resolve(frame:Land,x:number,z:number,bare:boolean) {
    const g=grids[frame]
    if (bare && !outside(g,x,z) && !(frame==='surface' && x<brink(z))) {
      const bytes = base[frame], row = 4*g.width
      const u = (x-g.minX)/g.step-.5, v = (z-g.minZ)/g.step-.5
      const i = Math.floor(u), j = Math.floor(v)
      if (i>=0 && j>=0 && i+1<g.width && j+1<g.height) {
        const p = j*row+4*i
        const flags = bytes[p+2] | bytes[p+6] | bytes[p+row+2] | bytes[p+row+6]
        const a = elevation(bytes,p), b = elevation(bytes,p+4)
        const c = elevation(bytes,p+row), d = elevation(bytes,p+row+4)
        if (!(flags & 128) && (Math.max(a,b,c,d)<=-24 || !(flags & 64) && Math.min(a,b,c,d)>=24))
          return triangle(a,b,c,d,u-i,v-j)
      }
    }
    const b = ground(frame,x,z)
    if (!b || b.excluded) return -Infinity
    const i = Math.floor(x), j = Math.floor(z), u = x-i, v = z-j
    const east = vertex(frame,i+1,j), south = vertex(frame,i,j+1)
    return u+v<=1 ? triangle(vertex(frame,i,j),east,south,0,u,v)
      : triangle(0,east,south,vertex(frame,i+1,j+1),u,v)
  }

  function sample(frame: FrameId, x: number, z: number): Sample {
    if (frame === 'threshold') {
      const height = ramp(x, z)
      return Number.isFinite(height) ? { ...empty, hasGround: true, height, ground: 'stone' } : empty
    }
    if (frame === 'void') return empty
    const nightfall = frame === 'surface' ? nightAt(night, x, z) : 0
    const b = ground(frame,x,z)
    if (!b) return { ...empty, nightfall }
    const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j
    const a = vertex(frame, i, j), east = vertex(frame, i + 1, j), south = vertex(frame, i, j + 1), d = vertex(frame, i + 1, j + 1)
    const dx = u + v <= 1 ? a - east : south - d, dz = u + v <= 1 ? a - south : east - d
    const l = 1 / Math.hypot(dx, 1, dz)
    return { ...b, height: triangle(a, east, south, d, u, v), hasGround: true, nightfall, normal: [dx * l, l, dz * l] }
  }
  return Object.assign(sample,{ height, nightfall:(x:number,z:number) => nightAt(night,x,z) })
}
