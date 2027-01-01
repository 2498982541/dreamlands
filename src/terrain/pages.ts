import { loadBinary } from '../stream/binary.ts'
import { DataArrayTexture, Vector2 } from 'three'
import type { FrameId } from '../core/frames.ts'
import type { FrameGraph } from '../render/graph.ts'
import type { openSite } from '../stream/site.ts'
import { pageBytes, pageKey, pageSize, type Atlas, type Land } from './field.ts'

const slot = (i: number, j: number) => (i % 3 + 3) % 3 + 3 * ((j % 3 + 3) % 3)
const tag = (i: number, j: number) => (j + 256) * 512 + i + 256
type Replacement = Awaited<ReturnType<typeof openSite>>

export const pageHeight=`
  vec4 page=patchAt(pos);
  if(page.x<0. || page.x+page.y==510.) return baseHeight(pos);
  // A snapped three-by-three cache always has 128 metres of apron.
  vec2 d=abs(pos-pageFocus);
  float blend=smoothstep(72.,116.,max(d.x,d.y));
  if(blend==0.) return y(page);
  vec4 farPage=patchAt(pos,true);
  return mix(y(page),farPage.x<0. ? baseHeight(pos) : y(farPage),blend);
`

export async function streamPages({ gpu, renderer }: FrameGraph, atlas: Atlas) {
  const index = new Map(atlas.tiles.map((t, n) => [pageKey(t.frame, t.i, t.j), n]))
  const data = new Uint8Array(index.size ? 9 * pageBytes : 0)
  const texture = new DataArrayTexture(data, pageSize, pageSize, 9)
  if (index.size) await gpu.texture(texture, data.byteLength)
  const tags = new Int32Array(9), active = new Uint32Array(8)
  const visible=new Uint32Array(8)
  const live = new Map<number, { stream: Replacement; committed: boolean; release(): void }>()
  const focus=new Vector2()
  const requests = new Int32Array(9).fill(-1)
  const uploads: Promise<void>[] = []
  const lifetime = new AbortController()
  let frame: FrameId, column: number, row: number, ready: Promise<void[]>
  function at(id: Land, x: number, z: number) {
    const i = Math.floor(x / 128), j = Math.floor(z / 128), s = slot(i, j)
    if (id !== frame || tags[s] !== tag(i, j)) return -1
    return s * pageBytes + 4 * (x - i * 128 + pageSize * (z - j * 128))
  }

  async function load(n: number, s: number, key: number) {
    const {signal}=lifetime
    const bytes = await loadBinary('/world/page-' + n + '.bin',signal)
      .then(buffer=>new Uint8Array(buffer),error=>{
        if (!signal.aborted) throw error
      })
    if (requests[s] !== n || !bytes) return
    if (bytes.length !== pageBytes) throw Error('Invalid terrain page ' + n)
    await gpu.queue.schedule(pageBytes, () => {
      if (requests[s] !== n) return
      data.set(bytes, s * pageBytes)
      texture.addLayerUpdate(s)
      texture.needsUpdate = true
      renderer.initTexture(texture)
      tags[s] = key
    },signal,true)
  }

  function move(id: FrameId, x: number, z: number) {
    for (const [i, { stream, committed }] of live) {
      const bit = 1 << (i & 31)
      if (committed && stream.root.parent) active[i >> 5] |= bit
      else active[i >> 5] &= ~bit
    }
    focus.set(x,z)
    const a = Math.floor(x / 128), b = Math.floor(z / 128)
    if (a === column && b === row && frame === id) return ready
    column = a
    row = b
    frame = id
    const jobs = []
    for (let j = b - 1; j <= b + 1; j++) for (let i = a - 1; i <= a + 1; i++) {
      const s = slot(i, j), n = index.get(pageKey(id, i, j)) ?? -1
      if (requests[s] !== n) {
        requests[s] = n
        tags[s] = 0
        if (n >= 0) uploads[s] = load(n, s, tag(i, j))
      }
      if (n >= 0) jobs.push(uploads[s])
    }
    ready = Promise.all(jobs)
    return ready
  }

  // Keep the capsule and its next fixed step on committed metre samples.
  function supported(id:FrameId,x:number,z:number) {
    if (!index.size || id==='threshold') return true
    if (id!==frame) return false
    for (let j=Math.floor((z-2)/pageSize);j<=Math.floor((z+2)/pageSize);j++)
      for (let i=Math.floor((x-2)/pageSize);i<=Math.floor((x+2)/pageSize);i++) {
        const s=slot(i,j)
        if (requests[s]>=0 && tags[s]!==tag(i,j)) return false
      }
    return true
  }

  function activate(stream: Replacement) {
    const i = atlas.owners.indexOf(stream.id)
    if (i < 0) throw Error('No patch for ' + stream.id)
    if (live.has(i)) throw Error('Already pinned ' + stream.id)
    const unpin = stream.pin()
    const entry = { stream, committed:false, release }
    live.set(i,entry)
    function release() {
      if (live.get(i)!==entry) return
      live.delete(i)
      active[i >> 5] &= ~(1 << (i & 31))
      unpin()
    }
    const loaded = stream.request(0).then(() => {
      if (live.get(i)!==entry) return
      if (!stream.collisionReady || !stream.colliders.length || !stream.root.parent) {
        release()
        throw Error('Replacement not ready ' + stream.id)
      }
      entry.committed = true
      active[i >> 5] |= 1 << (i & 31)
    })
    return { ready:loaded, release }
  }
  function dispose() {
    for (const { release } of live.values()) release()
    lifetime.abort()
    requests.fill(-1)
    texture.dispose()
  }
  return { at, move, supported, activate, visible,
    get estuary() { return gpu.frame.uEstuary.value?.image.data as Uint8Array | undefined },
    focus, owners:atlas.owners, texture, tags, active, data, kinds: atlas.kinds, dispose }
}

export type PageCache = Awaited<ReturnType<typeof streamPages>>
