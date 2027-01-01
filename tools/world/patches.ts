import waters from '../../content/world/waters.json' with { type: 'json' }
import { frameToLocal, localToFrame } from '../../src/core/coordinates.ts'
import type { SiteDef } from '../../src/core/site.ts'
import { chartX, chartZ, grids, kinds, read, pack, smooth, mix, pageBytes, pageKey, pageSize, type Atlas, type Land, type Tile } from '../../src/terrain/field.ts'
import { drift, grain } from '../../src/terrain/grain.ts'
import { channel } from '../../src/terrain/lines.ts'

// A site may fill the sea and move the banks, but the water of a river goes on through its ground.
function channels(pages: Map<string, Tile>) {
  const levels = new Map<string, Float32Array>()
  const at = (x: number, z: number) => [pageKey('surface', Math.floor(x / pageSize), Math.floor(z / pageSize)),
    (z & pageSize - 1) * pageSize + (x & pageSize - 1)] as const
  for (const { line, width } of waters.rivers) {
    const path = channel(line)
    for (let i = 0; i + 3 < path.length; i += 3) {
      const x = chartX(path[i]), z = chartZ(path[i + 1])
      const dx = chartX(path[i + 3]) - x, dz = chartZ(path[i + 4]) - z, length = Math.hypot(dx, dz)
      for (let s = 0; s <= length; s += .5) for (let side = -width * .2; side <= width * .2; side += .5) {
        const [key, k] = at(Math.round(x + (dx * s - dz * side) / length), Math.round(z + (dz * s + dx * side) / length))
        if (!pages.has(key)) continue
        if (!levels.has(key)) levels.set(key, new Float32Array(pageSize ** 2).fill(Infinity))
        levels.get(key)![k] = path[i + 2] + s / length * (path[i + 5] - path[i + 2])
      }
    }
  }
  return (x: number, z: number) => { const [key, k] = at(x, z); return levels.get(key)?.[k] ?? Infinity }
}

// The map knows one ground every eight metres, a page one to the metre. Rounded weights and a
// little wandering turn its squares into the banks and thickets they stand for.
function natural(bytes: Uint8Array, { minX, minZ, step, width, height }: typeof grids[Land], x: number, z: number) {
  const u = (x - minX) / step + .3 * Math.sin(z * .23 + 1.1 * Math.sin(x * .17)) + .12 * Math.sin(x * .9 + z * .7)
  const v = (z - minZ) / step + .3 * Math.sin(x * .21 + 1.3 * Math.sin(z * .19)) + .12 * Math.sin(z * .8 - x * 1.1)
  const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j
  const across = [.5 * (1 - a) ** 2, .5 + a - a * a, .5 * a * a], down = [.5 * (1 - b) ** 2, .5 + b - b * b, .5 * b * b]
  const shares = new Float32Array(16)
  let wetness = 0
  for (let q = 0; q < 3; q++) for (let p = 0; p < 3; p++) {
    const code = bytes[4 * (Math.min(height - 1, Math.max(0, j + q - 1)) * width + Math.min(width - 1, Math.max(0, i + p - 1))) + 2]
    const kind = (code & 15) === 15 ? 5 : code & 7, share = across[p] * down[q]
    // A brook one cell wide must not fall apart where it goes aslant.
    shares[kind] += share * (kind ? 1.3 : 1)
    wetness += share * (code >> 4 & 7) / 7
  }
  return { ground: kinds[shares.indexOf(Math.max(...shares))], wetness }
}
// Alone in open country, with nothing built in the feather. A straight feather leaves such a
// place on a table with four corners. Here the slope is as long as the drop needs, wanders,
// goes on outside the bounds, and its ground thins out in patches. Everywhere else roads,
// walls and quays stand in the feather and keep its height.
const open = new Set(['bnazic', 'cuppar-nombo', 'darkwood', 'dothur', 'gak', 'golthoth', 'ishara', 'jaren', 'liranian', 'mfunhoo', 'narthos', 'nkraal',
  'nomad-lands', 'oonai', 'ossaran', 'rokol', 'sacred-fount', 'sinara', 'sydathria', 'teloth', 'yeiroth', 'zobna', 'zulan-thek'])
const longest = 78
// How far the slope of a place may run before it meets the ground of another one.
function margin(site: SiteDef, sites: SiteDef[]) {
  const [l, t, r, b] = site.terrain!.bounds
  let room = longest
  for (const other of sites) if (other !== site && other.frame === site.frame) {
    const [a, c, d, e] = other.terrain!.bounds
    for (let i = 0; i <= 1; i += .05) for (const [x, z] of [[mix(a, d, i), c], [mix(a, d, i), e], [a, mix(c, e, i)], [d, mix(c, e, i)]]) {
      const [u, , v] = frameToLocal(site, localToFrame(other, [x, 0, z]))
      room = Math.min(room, Math.hypot(Math.max(l - u, u - r, 0), Math.max(t - v, v - b, 0)))
    }
  }
  return room
}

export function patches(base: Record<Land, Uint8Array>, sites: SiteDef[]) {
  const ordered = sites.filter(s => s.terrain && !s.id.startsWith('_')).sort((a, b) =>
    a.terrain!.priority - b.terrain!.priority || a.id.localeCompare(b.id, 'en'))
  const pages = new Map<string, Tile>()
  const near = new Map<string, [number, SiteDef, number][]>() // per page, in order of priority
  for (const [index, site] of ordered.entries()) {
    const frame = site.frame as Land
    const room = open.has(site.id) ? margin(site, ordered) : 0, [l, t, r, b] = site.terrain!.bounds.map((x, i) => x + (i < 2 ? -room : room))
    const corners = [[l, t], [l, b], [r, t], [r, b]].map(([x, z]) => localToFrame(site, [x, 0, z]))
    const ix = corners.map(p => Math.floor(p[0] / pageSize)), iz = corners.map(p => Math.floor(p[2] / pageSize))
    for (let j = Math.min(...iz); j <= Math.max(...iz); j++) for (let i = Math.min(...ix); i <= Math.max(...ix); i++) {
      const key = pageKey(frame, i, j)
      pages.set(key, { frame, i, j })
      near.set(key, [...near.get(key) ?? [], [index, site, room]])
    }
  }
  const rounds = new Map([...near].map(([key, local]) => [key, local.some(([,, room]) => room) ? [true, false] : [false]]))
  const tiles = [...pages.values()]
  const owners = ordered.map(s => s.id)
  if (owners.length > 256) throw Error('Too many patch owners')
  const atlas: Atlas = { tiles, owners, kinds: [...kinds] }
  const data = new Uint8Array(tiles.length * pageBytes)
  const beds = channels(pages)
  for (const [n, page] of tiles.entries()) for (let k = 0, key = pageKey(page.frame, page.i, page.j), local = near.get(key)!, round = rounds.get(key)!; k < pageSize ** 2; k++) {
    const x = page.i * pageSize + k % pageSize, z = page.j * pageSize + Math.floor(k / pageSize), frame = page.frame
    const grid = grids[frame]
    let { height, ground, wetness, excluded } = read(base[frame], grid, x, z, kinds)
    const original = height
    if (ground !== 'road' && !excluded) ({ ground, wetness } = natural(base[frame], grid, x, z))
    const riverGround = ground
    let owner = 0
    // What runs out beyond its bounds lies under every other place.
    for (const outside of round) for (const [index, site, room] of local) {
      const patch = site.terrain!, [l, t, r, b] = patch.bounds, f = patch.feather
      const [u, , v] = frameToLocal(site, [x, height, z])
      const edge = Math.min(u - l, v - t, r - u, b - v)
      if (outside !== edge < 0 || edge < -room) continue
      let alpha = f ? smooth(edge / f) : 1, thick: number
      const result = patch.sample(Math.max(l, Math.min(r, u)), Math.max(t, Math.min(b, v)), height - site.origin[1])
      if (outside) result.ground = patch.sample(u, v, height - site.origin[1]).ground
      if (open.has(site.id)) {
        const d = Math.hypot(Math.max(l + f - u, u + f - r, 0), Math.max(t + f - v, v + f - b, 0))
        const step = Math.abs(result.height + site.origin[1] - height), whole = f + room
        const bulge = Math.min(24, .28 * whole) * smooth(1.7 * drift(x, z, 41) - .35)
        const length = Math.min(whole - bulge, Math.max(f, 3.1 * step) * (.8 + .5 * drift(x + 500, z, 57)))
        // It does not reach into open water.
        const dry = mix(1, smooth((original - 1) / 5), smooth(d / f))
        alpha = (1 - smooth((d - bulge) / length)) * dry
        thick = alpha && 1 - Math.max(0, d - .6 * bulge) / Math.min(length, 1.5 * f)
        thick -= .30 * drift(x, z, 23) + .30 * drift(x, z, 9) + .28 * drift(x, z, 3.1) + .12 * grain(x, z)
      } else {
        // The ground of a place frays out into the land. Its height keeps the even feather.
        const a = f - Math.min(u - l, r - u), c = f - Math.min(v - t, b - v)
        const inside = f ? 1 - (a > 0 && c > 0 ? Math.hypot(a, c) : Math.max(a, c)) / f : 1
        const fray = .22 * Math.sin(x * .061 + 1.7 * Math.sin(z * .043)) + .16 * Math.sin(z * .137 + 1.3 * Math.sin(x * .091)) + .08 * Math.sin(x * .53 + z * .41)
        thick = inside + (inside < 1 ? fray : 0) - .5
      }
      height = mix(height, result.height + site.origin[1], alpha)
      wetness = mix(wetness, result.wetness, alpha)
      // Roads of the open land lead on over the slope.
      if (thick >= 0 && !(outside && ground === 'road')) { ground = result.ground; excluded = result.excluded; owner = index }
    }
    if (frame === 'surface' && height > original && height > beds(x, z) - .3) {
      height = original
      ground = riverGround
      wetness = 1
    }
    if (!atlas.kinds.includes(ground)) atlas.kinds.push(ground)
    if (atlas.kinds.length > 16) throw Error('Ground table overflow')
    const p = n * pageSize ** 2 + k
    // Seven steps of moisture would lie on a slope as rings.
    if (!excluded) wetness += (grain(x, z) - .5) / 7
    pack(data, p, height, atlas.kinds.indexOf(ground), wetness, owner, excluded)
    // Untouched vertices inherit the unquantised base, even across page seams.
    if (height === original) data[4 * p] = data[4 * p + 1] = 255
  }
  // Downsample only after every metre has been composed against the original.
  // Base cells never use road kind 7 (roads use a distance channel).
  // Reserve low nibble 15 for coarse replacements, with the owner in alpha.
  for (const [n,{frame,i,j}] of tiles.entries()) {
    const { minX,minZ,width,step }=grids[frame]
    for (let z=step/2; z<pageSize; z+=step) for (let x=step/2; x<pageSize; x+=step) {
      const p=n*pageBytes+4*(x+z*pageSize)
      const k=4*((i*pageSize+x-minX)/step-.5+width*((j*pageSize+z-minZ)/step-.5))
      const bytes=base[frame]
      if (bytes[k+2]&128) continue
      if (data[p]!==255 || data[p+1]!==255) {
        bytes[k]=data[p]
        bytes[k+1]=data[p+1]
        bytes[k+2]=data[p+2]&127
      }
      if (data[p+2]&128) {
        bytes[k+2]=(data[p+2]&112)|15
        bytes[k+3]=data[p+3]
      }
    }
  }
  return { atlas, data }
}
