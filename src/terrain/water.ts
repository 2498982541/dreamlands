import { BufferAttribute, BufferGeometry, ShapeUtils, Vector2 } from 'three'
import waters from '../../content/world/waters.json' with { type: 'json' }
import below from '../../content/world/underworld.json' with { type: 'json' }
import { brink, chartX, chartZ, smooth } from './field.ts'
import { tide } from '../../content/world/waves.ts'
import { channel } from './lines.ts'
import type { FrameId } from '../core/frames.ts'
import type { sampler } from './field.ts'
import type { Terrain } from './index.ts'

function sheet(position: number[], index: number[]) {
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export const seaColumns = 129
export const fallColumns = 17
export const cascade = (distance: number) => -3900*(distance/650)**2

// Both sides of the lip share the same rows, even when the grid expands
// towards the horizon. No LOD boundary crosses a displaced triangle.
function spacing(i:number) {
  const t=Math.abs(i)
  return Math.sign(i)*(.38*t+.00065*t**3+60000*(t/64)**24)
}

function waterGrid(fall:boolean) {
  const pos:number[]=[], offsets:number[]=[], index:number[]=[]
  const width=fall ? fallColumns : seaColumns
  for(let row=0;row<seaColumns;row++) {
    const z=(row-64)*224
    const x=brink(z)
    for(let col=0;col<width;col++) {
      const distance=650*(col/16)**2.5
      const n=pos.length/3
      if(fall) pos.push(x-distance,cascade(distance),z)
      else pos.push(x+(20480-x)*col/128,0,z)
      offsets.push(fall ? distance : spacing(col-64),spacing(row-64))
      if(!row || !col) continue
      index.push(n-width-1,n-1,n,n-width-1,n,n-width)
    }
  }
  const g=sheet(pos,index)
  g.setAttribute('uv',new BufferAttribute(new Float32Array(offsets),2))
  return g
}

export const ocean=()=>waterGrid(false)
export const waterfall=()=>waterGrid(true)

export function freshwater() {
  const pos: number[] = [], index: number[] = [], flow: number[] = []
  for (const river of waters.rivers) {
    const path = channel(river.line)
    for (let i = 0; i < path.length; i += 3) {
      const a = Math.max(i - 3, 0), b = Math.min(i + 3, path.length - 3)
      const dx = path[b] - path[a], dz = path[b + 1] - path[a + 1], length = Math.hypot(dx, dz)
      const x = chartX(path[i]), z = chartZ(path[i + 1]), y = path[i + 2] + .12
      const r = (river.width * .5 + 11) / length
      const k = pos.length / 3
      for (const side of [-1, 0, 1]) {
        pos.push(x - side * dz * r, y, z + side * dx * r)
        flow.push(dx / length, dz / length)
      }
      if (i) for (const n of [k, k + 1]) index.push(n - 3, n + 1, n, n - 3, n - 2, n + 1)
    }
  }
  for (const { level, ring } of waters.lakes) {
    const k = pos.length / 3, points: Vector2[] = []
    for (let i = 0; i < ring.length; i += 2) {
      const x = chartX(ring[i]), z = chartZ(ring[i + 1])
      pos.push(x, level + .09, z)
      flow.push(0, 0)
      points.push(new Vector2(x, z))
    }
    for (const [a, b, c] of ShapeUtils.triangulateShape(points, [])) index.push(k + a, k + c, k + b)
  }
  const g = sheet(pos, index)
  g.setAttribute('uv', new BufferAttribute(new Float32Array(flow), 2))
  return g
}

export const oil = ocean

export function pools() {
  const pos: number[] = [], index: number[] = []
  for (const [x, z, w, h] of [below.sea, below.lake]) {
    const n = pos.length / 3
    for (const i of [-1, 1]) for (const j of [-1, 1]) pos.push(x + i * w * 1.35, 0, z + j * h * 1.35)
    index.push(n, n + 1, n + 2, n + 2, n + 1, n + 3)
  }
  return sheet(pos, index)
}

// Index the actual graded triangles. At bends a nearest-line projection
// can pick a different segment, especially on the outside of the ribbon.
export function waterQuery(sample: ReturnType<typeof sampler>, g: BufferGeometry, areas: Uint8Array, waveTime: { value: number }) {
  const height=tide(areas,waveTime)
  const { position: p, uv } = g.attributes, indices = g.index!.array
  const bins = new Map<number, number[]>()
  const cell = (x: number) => Math.floor(x / 128)
  for (let k = 0; k < indices.length; k += 3) {
    const a = indices[k], b = indices[k + 1], c = indices[k + 2]
    const x = [p.getX(a), p.getX(b), p.getX(c)], z = [p.getZ(a), p.getZ(b), p.getZ(c)]
    for (let j = cell(Math.min(...z)); j <= cell(Math.max(...z)); j++)
      for (let i = cell(Math.min(...x)); i <= cell(Math.max(...x)); i++) {
        const key = j * 512 + i
        if (!bins.has(key)) bins.set(key, [])
        bins.get(key)!.push(k)
      }
  }
  function depth(x:number,z:number) {
    if (bins.has(cell(z)*512+cell(x))) return water('surface',x,z)?.depth ?? -Infinity
    const bed = sample.height('surface',x,z)
    if (bed===-Infinity || sample.nightfall(x,z)===1) return -Infinity
    // Keel and wading probes only need the moving waterline near land.
    // Even the sum of all amplitudes is below 2.85 m at full fetch.
    return bed < -5 ? -bed : height(x,z,-bed,false)-bed
  }
  function water(frame:FrameId,x:number,z:number):ReturnType<Terrain['water']> {
    if (frame !== 'surface' && frame !== 'moon' && frame !== 'underworld') return null
    const bed = sample.height(frame,x,z)
    if (bed===-Infinity || frame==='surface' && sample.nightfall(x,z)===1) return null
    if (frame === 'underworld' && ![below.lake, below.sea].some(([a, b, w, h]) =>
      Math.abs(x - a) <= w * 1.35 && Math.abs(z - b) <= h * 1.35)) return null
    let level = 0, dx = frame === 'surface' ? -smooth(1 - (x - brink(z)) / 1600) : 0, dz = 0
    const list = frame === 'surface' && bins.get(cell(z) * 512 + cell(x))
    if (list) for (const k of list) {
      const a = indices[k], b = indices[k + 1], c = indices[k + 2]
      const ax = p.getX(a), az = p.getZ(a), bx = p.getX(b) - ax, bz = p.getZ(b) - az
      const cx = p.getX(c) - ax, cz = p.getZ(c) - az, det = bx * cz - cx * bz
      const v = ((x - ax) * cz - (z - az) * cx) / det
      const w = ((z - az) * bx - (x - ax) * bz) / det, u = 1 - v - w
      if (u < 0 || v < 0 || w < 0) continue
      const y = p.getY(a) * u + p.getY(b) * v + p.getY(c) * w
      if (y < level) continue
      level = y
      dx = uv.getX(a) * u + uv.getX(b) * v + uv.getX(c) * w
      dz = uv.getY(a) * u + uv.getY(b) * v + uv.getY(c) * w
    }
    if (!level && frame!=='underworld') level=height(x,z,-bed,frame==='moon')
    return { level, depth: level - bed, current: [dx, dz] }
  }
  return { water,depth,waveTime }
}
