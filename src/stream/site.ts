import { loadBinary } from './binary.ts'
import {
  Box3, BufferAttribute, DataTexture, Group, InstancedMesh, Mesh, MeshBasicMaterial, Sphere, Vector3,
} from 'three'
import type { MeshBVH } from 'three-mesh-bvh'
import type { AssetManifest, Chunk, Lod } from '../core/assets.ts'
import type { EventBus } from '../core/events.ts'
import type { Vec3 } from '../core/frames.ts'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { geometryOf, short, step } from '../core/mesh.ts'
import type { Drawable, MaterialFactory } from '../render/material.ts'
import type { Resources } from '../render/resources.ts'
import type { Bulk } from './behind.ts'
import { clearGrove } from '../flora/forest.ts'
import { decodeColliders } from './collision.ts'
import { runtimes, sites } from './registry.ts'
import { cells } from './cells.ts'
export { selectLod } from './cells.ts'

export type SiteState = 'requested' | 'decoded' | 'uploaded' | 'collision-ready' | 'active' | 'resident'

// Three updates invisible descendants too. Keep the parent link to the
// silhouette for runtimes, but skip the cached district's matrix walk.
class Detail extends Group {
  override updateMatrixWorld(force?:boolean) {
    if (this.visible) super.updateMatrixWorld(force)
  }
}

export function openSite(id: string, gpu: Resources, events: EventBus) {
  const base = '/sites/' + id + '/'
  const site = { ...sites[id],light:{ ...sites[id].light } }
  const root = new Group(), content=new Detail()
  root.add(content)
  content.visible=false
  root.name = id
  const pivots = new Map<string, Group>()
  const textures = new Map<string, DataTexture>()
  const colliders: MeshBVH[] = []
  let manifest: AssetManifest
  let state: SiteState = 'resident'
  let lod: Lod | undefined
  let detach: (() => void) | undefined
  let pins = 0, scale=1
  const local = new Vector3()
  let overview: Promise<void> | undefined, proxy:Drawable
  let bulk: Bulk | undefined
  let lifetime:AbortController
  let pending: Promise<void> | undefined
  let wanted: Lod | undefined
  let detail: Drawable[] = []
  const levels = new Map<string, Drawable>()
  let collisionBytes=0
  const prototypes: Drawable[] = []
  const batches:ReturnType<typeof cells>[]=[]

  function free(objects: Drawable[]) {
    for (const object of objects) {
      object.removeFromParent()
      gpu.queue.retire(object.material)
      gpu.queue.retire(object.geometry)
      if (object instanceof InstancedMesh) gpu.queue.retire(object)
    }
    objects.length=0
  }

  async function read(unit: { path: string; bytes: number }) {
    // Cached packs can answer every cell in one microtask turn. Admit their
    // slices through the same frame budget as the eventual GPU transfers.
    if(gpu.queue.controlled) await gpu.queue.schedule(0,()=>{})
    const buffer = await loadBinary(base + unit.path)
    if (buffer.byteLength !== unit.bytes) throw new Error('Invalid unit ' + unit.path)
    return buffer
  }

  async function horizon() {
    manifest=await (await fetch(base+'manifest.json')).json()
    root.rotation.y=manifest.yaw
    for (const mesh of manifest.meshes) {
      const pivot = new Group()
      pivot.name = mesh.name
      pivot.position.set(...mesh.position)
      pivots.set(mesh.name, pivot)
      content.add(pivot)
    }
    // Reassemble the silhouette's quantisation boxes into one resident draw.
    const { chunks, position } = manifest.silhouette
    const bounds = new Box3()
    const parts = await Promise.all(chunks.map(async chunk => {
      const g = geometryOf(chunk,await read(chunk))
      bounds.union(g.boundingBox!)
      const xyz = g.attributes.position.array
      g.setAttribute('position',new BufferAttribute(
        Float32Array.from(xyz,(v,i) => (v + chunk.offset[i%3]/step)/short),3))
      return g
    }))
    const geometry = mergeGeometries(parts)
    geometry.boundingSphere = bounds.getBoundingSphere(new Sphere())
    proxy = new Mesh(geometry,new MeshBasicMaterial())
    proxy.name = chunks[0].name
    proxy.position.set(...position)
    const {origin,yaw}=manifest, {center,radius}=geometry.boundingSphere, c=Math.cos(yaw), s=Math.sin(yaw)
    const px=center.x+position[0], pz=center.z+position[2]
    // Smoke, banners and trees rise above the outline.
    bulk={x:origin[0]+c*px+s*pz,z:origin[2]-s*px+c*pz,radius:radius+40,top:origin[1]+position[1]+bounds.max.y+40}
    await gpu.mesh(proxy,{site,textures,chunk:{...chunks[0],offset:[0,0,0]}})
    root.add(proxy)
  }

  async function prepare(chunk:Chunk,repeated=false,factory?:MaterialFactory) {
    const {signal}=lifetime
    const data=await read(chunk)
    if (signal.aborted) return
    const geometry=geometryOf(chunk,data)
    geometry.userData.layers=chunk.layers
    const material=new MeshBasicMaterial()
    const object:Drawable=repeated ? new InstancedMesh(geometry,material,0) : new Mesh(geometry,material)
    object.name=chunk.name
    // A cell can request a new level and unload during the same upload drain.
    if (repeated) prototypes.push(object)
    await gpu.mesh(object,{site,textures,chunk,factory,signal})
    if (!signal.aborted) return object
    if (!repeated) free([object])
  }

  async function use(name:string,factory:MaterialFactory) {
    const group=new Group()
    const mesh=manifest.meshes.find(m=>m.name===name && m.authored)!
    for (const object of await Promise.all(mesh.lods[0].map(c=>prepare(c,false,factory)))) {
      if (!object) continue
      prototypes.push(object)
      group.add(object)
    }
    return group
  }

  async function activate() {
    const {signal}=lifetime
    const [attach,buffers] = await Promise.all([
      runtimes[id](), Promise.all(manifest.colliders.map(read)).then(data =>
        !signal.aborted && data.length ? decodeColliders(data) : []),
      Promise.all(manifest.textures.map(async tile => {
        const data=await read(tile)
        if (signal.aborted) return
        const image = new DataTexture(new Uint8Array(data),tile.width,tile.height)
        await gpu.texture(image,tile.bytes,signal)
        textures.set([tile.name,tile.x,tile.y].join('/'),image)
      })),
    ])
    colliders.push(...buffers)
    // Allow for the index and BVH beside the decoded triangle soup.
    collisionBytes=manifest.colliders.reduce((n,c)=>n+2*c.bytes,0)
    if (signal.aborted) return
    for (const mesh of manifest.meshes) if (mesh.cells) {
      batches.push(cells(mesh,pivots.get(mesh.name)!,gpu,read,c=>prepare(c,true),signal))
    }
    await Promise.all(batches.map(b=>b.start(local,scale)))
    return attach
  }

  function clear() {
    detach?.()
    detach=undefined
    clearGrove(content)
    free([...levels.values()])
    levels.clear()
    detail=[]
    collisionBytes=0
    for (const batch of batches) batch.dispose()
    batches.length=0
    free(prototypes)
    for (const image of textures.values()) image.dispose()
    textures.clear()
    for (const tree of colliders) tree.geometry.dispose()
    colliders.length=0
    content.visible=false
    proxy.visible=true
    lod=undefined
    state='resident'
  }

  async function replace() {
    await (overview ??= horizon())
    const attach = lod === undefined && wanted!==undefined ? await activate() : undefined
    while (wanted!==undefined && lod !== wanted) {
      const level = wanted
      state = 'requested'
      const chunks = manifest.meshes.flatMap(m => m.cells || m.authored ? [] : m.lods[level])
      state = 'decoded'
      // Several levels can share a chunk. Keep its upload until site eviction.
      const next = await Promise.all(chunks.map(async c=>{
        const key=c.name+'/'+c.path, cached=levels.get(key)
        if (cached) return cached
        const object=await prepare(c)
        if (object) levels.set(key,object)
        return object
      }))
      state = 'uploaded'
      if (lifetime.signal.aborted) break
      if (level!==wanted) continue
      for (const object of detail) object.removeFromParent()
      detail = next.filter(o=>!!o)
      for (const object of detail) pivots.get(object.name)!.add(object)
      lod = level
      state = 'collision-ready'
      if (attach && !detach) {
        for (const mesh of manifest.meshes) if (mesh.cells) pivots.get(mesh.name)!.visible = true
        detach = await attach({ site, root:content, anchors: manifest.anchors, textures, events, gpu, use })
      }
    }
    if (wanted===undefined || lifetime.signal.aborted) clear()
    else {
      state='active'
      content.visible=true
      proxy.visible=false
    }
    pending=undefined
    if (wanted!==undefined && lod!==wanted) await request(wanted)
  }

  function request(level: Lod):Promise<void> {
    wanted = level
    if (!pending && lod !== level) {
      state = 'requested'
      if (lod===undefined) lifetime=new AbortController()
      pending = replace()
    }
    return pending ?? Promise.resolve()
  }

  function unload() {
    if (pins || state==='resident') return false
    wanted=undefined
    if (state!=='collision-ready') lifetime.abort()
    if (!pending) clear()
    return true
  }

  return {
    id, site, root, colliders, request, unload,
    get collisionBytes() { return collisionBytes },
    get manifest() { return manifest },
    get pending() { return pending },
    preview() { overview ??= horizon() },
    get overview() { return overview },
    get bulk() { return bulk },
    get state() { return state },
    get detailed() { return root.visible && content.visible },
    get pinned() { return pins>0 },
    get lod() { return lod },
    get collisionReady() { return lod !== undefined },
    pin() { pins++; return () => { pins-- } },
    rebase(eye: Vec3, lodScale:number, detailed=true) {
      content.visible=detailed && lod!==undefined && state!=='collision-ready'
      if (proxy) proxy.visible=!content.visible
      if (root.visible) overview ??= horizon()
      const { origin,yaw } = manifest ?? site
      const x = eye[0]-origin[0], y = eye[1]-origin[1], z = eye[2]-origin[2]
      root.position.set(-x,-y,-z)
      const c = Math.cos(yaw), s = Math.sin(yaw)
      local.set(c*x-s*z,y,s*x+c*z)
      scale=lodScale
      if (root.visible && content.visible) for (const batch of batches) batch.update(local,scale)
    },
    dispose() {
      if (state !== 'resident' && !unload()) throw new Error('Site still in use ' + id)
      if (proxy) free([proxy])
      root.removeFromParent()
    },
  }
}
