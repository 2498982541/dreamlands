import { BufferGeometry, BufferAttribute, type Camera, type Material, type Vector3 } from 'three'
import { SurfaceMaterial, type Drawable } from '../render/material.ts'
import type { Resources } from '../render/resources.ts'
import { brink, grids, type Land } from './field.ts'
import type { shares } from './shares.ts'

export const radius = 64
export const levels = 11
const stride = radius * 2 + 2
const vertices = new Int8Array(stride * stride * 3)
for (let i = 0; i < stride * stride; i++) {
  vertices[3 * i] = i % stride - radius - 1
  vertices[3 * i + 2] = Math.floor(i / stride) - radius - 1
}

const position = new BufferAttribute(vertices, 3, true)

// Whole blocks can be copied straight into the draw list. Only the few
// blocks straddling the edge of the world need individual cell tests.
function template(centre: boolean) {
  const indices: number[] = []
  const blocks: { x: number; z: number; width: number; start: number }[] = []
  function block(x: number, z: number, width: number) {
    blocks.push({ x, z, width, start: indices.length })
    for (let j = z; j < z + width; j++) for (let i = x; i < x + width; i++) {
      const a = (j + radius + 1) * stride + i + radius + 1
      indices.push(a, a + stride, a + 1, a + 1, a + stride, a + stride + 1)
    }
  }
  for (let z = -64; z < 64; z += 8) for (let x = -64; x < 64; x += 8) {
    if (centre || x < -32 || x >= 32 || z < -32 || z >= 32) block(x, z, 8)
  }
  // Negative apron for odd snap parities.
  for (let i = -65; i < 64; i++) block(-65, i, 1)
  for (let i = -64; i < 64; i++) block(i, -65, 1)
  const source = Uint16Array.from(indices)
  const spans = blocks.map(({ x, z, width, start }) =>
    ({ x, z, width, cells: source.subarray(start, start + width * width * 6) }))
  if(centre) return {blocks:spans,source,offsets:[]}
  // Duplicate a turn in the immutable half of the index buffer so even
  // a sector across north is one contiguous draw, with no upload on turns.
  const sectors=Array.from({length:16},()=>[] as Uint16Array[])
  for(const {x,z,width,cells} of spans) {
    const a=Math.atan2(z+width*.5,x+width*.5)
    sectors[Math.floor(a*8/Math.PI+16)%16].push(cells)
  }
  const sorted=new Uint16Array(source.length), offsets:number[]=[]
  let start=0
  for(const sector of sectors) {
    offsets.push(start)
    for(const cells of sector) {
      sorted.set(cells,start)
      start+=cells.length
    }
  }
  return {blocks:spans,source:sorted,offsets}
}
const templates = [template(false), template(true)]

export function grid(centre: boolean) {
  const g = new BufferGeometry()
  g.setAttribute('position', position)
  const {source}=templates[+centre]
  const index=new Uint16Array(source.length*(centre?1:2))
  index.set(source)
  if(!centre) index.set(source,source.length)
  g.setIndex(new BufferAttribute(index,1))
  g.setDrawRange(0,source.length)
  return g
}

// A column stores only its first rock. The shader still tests isolated fissures.
export function coverage(frame: Land, bytes: Uint8Array) {
  const g = grids[frame], { minX, minZ, step, width, height } = g
  const east = minX + width * step, south = minZ + height * step
  const first = new Uint16Array(width)
  let last = 0
  if (frame === 'surface') for (let i = 0; i < width; i++) {
    let j = 0
    while (j < height && bytes[4 * (j * width + i) + 2] >= 128) j++
    first[i] = j
    last = Math.max(last, j)
  }
  return function covered(x: number, z: number, r: number, h = r) {
    if (x >= east || z >= south || x + r <= minX || z + h <= minZ) return -1
    let full = x >= minX && x + r <= east && z >= minZ && z + h <= south
    if (frame === 'surface') {
      if (x + r <= brink(Math.min(z + h, Math.max(z, 3000)))) return -1
      full &&= x >= Math.max(brink(z), brink(z + h))
    }
    if (z < minZ + last * step) {
      const l = Math.max(0, Math.floor((x - minX) / step)), a = Math.min(width, Math.ceil((x + r - minX) / step))
      // A distant bend of the Rim can lie south of every ring at Kadath.
      // Keep the resident full index buffer when these columns are clear.
      if (full) {
        const top = (z - minZ) / step
        let i = l
        while (i < a && first[i] <= top) i++
        if (i === a) return 1
      }
      const bottom = (z + h - minZ) / step
      for (let i = l; i < a; i++) if (first[i] < bottom) return 0
      return -1
    }
    return full ? 1 : 0
  }
}

// open paints the same grid wherever the short program of the ground is enough.
export function ring(mesh: Drawable, level: number, shift: number, test: ReturnType<typeof coverage>, gpu: Resources,
  open: Drawable[] = [], share?: ReturnType<typeof shares>) {
  const { blocks, source, offsets } = templates[+(level === 0)]
  const step = 2 ** level, index = mesh.geometry.index!
  const array = index.array as Uint16Array
  mesh.renderOrder=50+level // whatever stands on the ground hides some of it
  let left = NaN, top = NaN, full = true, pending=false, state=1
  // The full program takes the arc from the first special sector to the last one, the open one
  // what is left on either side of it. Where they met in one sector, each would pay for the
  // pixels of the other.
  const special=new Uint8Array(16)
  let kept:{start:number;count:number}|undefined
  function divide(object: unknown, geometry: BufferGeometry, material: Material, a=0, b=15, whole=false) {
    if(!(material instanceof SurfaceMaterial)) return
    kept={...geometry.drawRange}
    const side=open.indexOf(object as Drawable)
    let lo=b+1, hi=b
    if(gpu.frame.uClimate.value.w>0) lo=a
    else for(let i=a;i<=b;i++) if(special[i%16]) { if(lo>b) lo=i; hi=i }
    if(whole && lo<=b) { lo=a; hi=b }
    if(side===0) { hi=lo-1; lo=a }
    if(side===1) { lo=hi+1; hi=b }
    if(hi<lo) geometry.drawRange.count=0
    else if(!whole) {
      const start=offsets[lo%16], end=offsets[(hi+1)%16]
      geometry.setDrawRange(start,end-start+(end<=start ? source.length : 0))
    }
  }
  const restore: Drawable['onAfterRender']=(_renderer,_scene,_camera,geometry)=>{
    if(kept) geometry.setDrawRange(kept.start,kept.count)
    kept=undefined
  }
  function before(this: unknown, _renderer: unknown, _scene: unknown, camera: Camera, geometry: BufferGeometry, material: Material) {
    if(geometry.drawRange.count<=3) return
    if(!full || !level) { if(open.length) divide(this,geometry,material,0,15,true); return }
    const m=camera.matrixWorld.elements, p=camera.projectionMatrix.elements
    const cos=1/Math.sqrt(1+1/p[0]**2+1/p[5]**2)
    const horizontal=Math.hypot(m[8],m[10])
    if(cos<=Math.abs(m[9])) {
      geometry.setDrawRange(0,source.length)
      if(open.length) divide(this,geometry,material)
      return
    }
    const centre=Math.atan2(-m[10],-m[8])*8/Math.PI+16
    // Radius of an eight-cell block, two snap cells and one jitter sample.
    const half=(Math.acos(Math.sqrt(cos*cos-m[9]**2)/horizontal)+.29)*8/Math.PI
    const a=Math.floor(centre-half)%16, b=Math.ceil(centre+half)%16
    const start=offsets[a], end=offsets[b]
    geometry.setDrawRange(start,end-start+(b<=a ? source.length : 0))
    if(open.length) divide(this,geometry,material,a,(b<=a ? b+16 : b)-1)
  }
  for(const part of [mesh,...open]) {
    part.renderOrder=mesh.renderOrder
    part.onBeforeRender=before
    if(open.length) part.onAfterRender=restore
  }
  function compact() {
    let count = 0
    for (const { x, z, width, cells } of blocks) {
      const a = left + x * step, b = top + z * step
      const state = test(a, b, width * step)
      if (state < 0) continue
      if (state || width === 1) {
        array.set(cells, count)
        count += cells.length
      } else {
        let k = 0
        for (let j = 0; j < width; j++) for (let i = 0; i < width; i++, k += 6) {
          if (test(a + i * step, b + j * step, step) < 0) continue
          for (let v = 0; v < 6; v++) array[count++] = cells[k + v]
        }
      }
    }
    return count
  }
  function show(visible: boolean) {
    mesh.visible=visible
    for (const part of open) part.visible=visible && special.includes(0)
  }
  return (eye: Vector3) => {
    mesh.position.copy(eye)
    for (const part of open) part.position.copy(eye)
    const x = Math.floor((eye.x - shift) / step) * step + shift
    const z = Math.floor((eye.z - shift) / step) * step + shift
    if (left === x && top === z) return
    left = x
    top = z
    share?.(eye.x,eye.z,level,special)
    state = test(x - 65 * step, z - 65 * step, 129 * step)
    show(mesh.visible)
    if (pending) return
    if (state<0 || (full && state>0)) {
      show(state>0)
      return
    }
    // The clipmap may snap again before the transfer fits. Only compact
    // the latest snap, then expose the prefix together with its GL buffer.
    pending=true
    void gpu.queue.schedule(source.byteLength,()=>{
      pending=false
      if (state>0) array.set(source)
      const count = state<0 ? 0 : state>0 ? source.length : compact()
      if (count) {
        index.addUpdateRange(0,count)
        index.needsUpdate=true
        gpu.flush(mesh)
      }
      mesh.geometry.setDrawRange(0,count)
      full=state>0
      show(count!==0)
    })
  }
}
