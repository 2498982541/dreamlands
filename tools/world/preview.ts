import { readBinary } from '../bake/binary.ts'
import { writeFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import { divide } from './rim.ts'
import { w, h, Z } from './grid.ts'
import { clamp, mix } from '../../src/terrain/field.ts'
import regions from '../../content/world/regions.json' with { type: 'json' }

const colours = regions.colours.map(row => row.map(hex => Number.parseInt(hex, 16)))
const water = [0x081327, 0x142f4b, 0x25556c, 0x459594, 0x79bcad]
export function paints(data: Uint8Array, dir:string) {
  const province = readBinary(dir+'/regions.bin')
  const streams = readBinary('build/world-drainage.bin')
  const night = readBinary(dir+'/nightfall.bin')
  const level = (p: number) => (data[4 * p] + data[4 * p + 1] * 256) * .125 - 3000
  function colour(p: number) {
    const code = data[4 * p + 2], kind = (code & 8) && Math.abs(data[p*4+3]-128) < 32 ? 7 : code & 7, wet = (code >> 4) / 7
    const j = Math.floor(p / w), i = p % w, y = level(p)
    const q = (j >> 2) * (w / 4) + (i >> 2), id = province[q * 4 + 2]
    const rim = Z(j) - divide[i], wall = rim < 0
    const sea = !wall && y < 0
    const river = kind === 4 && wet === 1 && !sea && !wall
    const east = Math.min(w - 1 - i, 13), west = Math.min(i, 13)
    const north = Math.min(j, 13), south = Math.min(h - 1 - j, 13)
    const dx = (level(p + Math.min(2, east)) - level(p - Math.min(2, west))) / 32
    const dz = (level(p + w * Math.min(2, south)) - level(p - w * Math.min(2, north))) / 32
    const slope = Math.sqrt(dx * dx + dz * dz)
    const boost = (sea ? 1 : 1.12) + 3 / (1 + 10 * slope)
    const diffuse = (.64 + boost * (.76 * dx + .54 * dz)) / Math.sqrt(1 + boost * boost * slope * slope)
    const relief = (4 * y - level(p + east) - level(p - west) - level(p + south * w) - level(p - north * w)) / 270
    let light = .69 + .48 * diffuse + .23 * Math.max(-1, Math.min(1, relief))
    const [grass, stone, sand] = colours[id]
    let a = [grass, stone, sand, 0xd9e6e8, 0x38796f, 0x504956, 0x345342, 0xb99b6c][kind]
    let b = kind === 0 ? 0x498465 : kind === 1 ? 0xb2a699 : stone
    let t = kind === 0 ? wet * .67 : clamp(y / 3000) * .29
    if (sea) {
      const depth = 4 * Math.exp(-Math.sqrt(-y) * .044)
      a = water[Math.floor(depth)]
      b = water[Math.ceil(depth)]
      t = depth % 1
      light = .62 + .45 * light
    } else if (river) {
      a = 0x549fa1
      light = 1
      t = 0
    } else if (wall || code >= 128) {
      a = 0x252435
      t = 0
      light *= code >= 128 ? 0 : clamp(1 + y / 2600)
    } else if (kind !== 3) {
      if (id === 2) light *= .79
      if (kind === 5 && id === 20) a = 0x736960
      light *= 1.06 - .18 * wet - .16 * clamp((streams[p] - 55) / 80)
    }
    const dusk = night[q] / 255
    if (!wall && rim < 200) light *= .49 + .51 * clamp(rim / 200)
    const channel = (s: number) => Math.min(255, Math.max(0, light * mix((a >> s) & 255, (b >> s) & 255, t)
      * (1 - dusk * (.19 + .017 * s)))) | 0
    return (channel(16) << 16) | (channel(8) << 8) | channel(0)
  }
  return { level, colour }
}

export function preview(data: Uint8Array, dir:string) {
  const image = new PNG({ width: w / 2, height: h / 2 })
  const { colour } = paints(data,dir)
  for (let j = 0; j < h; j += 2) for (let i = 0; i < w; i += 2) {
    const p = j * w + i
    const rgb = colour(p), dst = j * w + i * 2
    image.data[dst] = rgb >> 16
    image.data[dst + 1] = rgb >> 8
    image.data[dst + 2] = rgb
    image.data[dst + 3] = 255
  }
  writeFileSync('build/shots/world/relief.png', PNG.sync.write(image))
}
