import { createHash } from 'node:crypto'
import { globSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { Box3, Vector3, type Matrix4 } from 'three'
import { MeshoptSimplifier } from 'meshoptimizer'
import { instanceBytes, unitLimit, type AssetManifest, type BakedMesh } from '../../src/core/assets.ts'
import { random } from '../../src/core/random.ts'
import { step } from '../../src/core/mesh.ts'
import type { Bake, SiteDef } from '../../src/core/site.ts'
import { cached, record } from './step.ts'
import { writeBinary } from './binary.ts'
import { bakeMesh, type WriteUnit } from './mesh.ts'

function boxOf(mesh: BakedMesh) {
  const box = new Box3()
  for (const { bounds } of mesh.lods[0]) {
    box.expandByPoint(new Vector3(...bounds.min))
    box.expandByPoint(new Vector3(...bounds.max))
  }
  return box
}

function place(site: SiteDef, mesh: BakedMesh, transforms: readonly Matrix4[], cellSize: number, write: WriteUnit, bounds: Box3) {
  const cells = new Map<string,Matrix4[]>()
  for (const matrix of transforms) {
    const key = matrix.elements.slice(12,15).map(x => Math.floor(x/cellSize)).join('/')
    if (!cells.has(key)) cells.set(key,[])
    cells.get(key)!.push(matrix)
  }
  const box = boxOf(mesh)
  const size = Math.floor(unitLimit/instanceBytes)
  const rng = random(site.id + '/' + mesh.name)
  for (const group of cells.values()) for (let i=0; i<group.length; i+=size) {
    const batch = group.slice(i,i+size)
    const count = batch.length
    const data = new Float32Array(count * instanceBytes/4)
    const cell = new Box3()
    batch.forEach((matrix,j) => {
      matrix.toArray(data,16*j)
      data[count*16 + 2*j] = Math.floor(rng()*site.realm.inks.length)
      data[count*16 + 2*j+1] = .72 + .28*rng()
      cell.union(box.clone().applyMatrix4(matrix))
    })
    mesh.cells!.push({ ...write(mesh.name,data.buffer), count,
      bounds: { min: cell.min.toArray(), max: cell.max.toArray() } })
    bounds.union(cell.translate(new Vector3(...mesh.position)))
  }
}

export async function compile(site: SiteDef, bake: Bake, inputs: string[] = []) {
  const out = 'build/assets/sites/' + site.id
  const file = out + '/manifest.json'
  const dependencies = globSync([
    'pnpm-lock.yaml', 'tools/bake/{*,strokes/*}.ts', 'src/core/!(save|quality|*.test).ts', 'src/kits/**/*.ts',
    'src/regions/' + site.id + '/**/*.*', ...inputs,
  ]).filter(path => !path.endsWith('.test.ts') && !path.endsWith('/runtime.ts')).sort()
  const hash = createHash('sha256').update(process.version)
  for (const path of dependencies) hash.update(path).update('\0').update(readFileSync(path))
  const key = hash.digest('hex')
  const cache = 'site-' + site.id
  if (cached(cache,key)) return false
  for (const path of globSync(out + '/{manifest.json,*.bin}')) unlinkSync(path)
  await MeshoptSimplifier.ready
  mkdirSync(out, { recursive: true })
  const { id, frame, zone, origin, yaw, terrain } = site
  const bounds = new Box3()
  const manifest: AssetManifest = {
    id, frame, zone, origin, yaw, key, dependencies,
    bounds: { min: origin, max: origin },
    meshes: [], colliders: [], textures: [], anchors: site.anchors,
    silhouette: { position: [0,0,0], chunks: [] },
    patch: terrain ? { bounds: terrain.bounds, priority: terrain.priority, feather: terrain.feather } : null,
  }
  const paths = new Map<string,string>()
  const write: WriteUnit = (name, data) => {
    if (data.byteLength > unitLimit) throw new Error('Oversized upload ' + name)
    // Simplification often preserves a whole chunk, even when neighbouring chunks change.
    const bytes = new Uint8Array(data)
    const hash = createHash('sha256').update(bytes).digest('hex')
    let path = paths.get(hash)
    if (!path) {
      path = paths.size + '.bin'
      writeBinary(out + '/' + path, bytes)
      paths.set(hash,path)
    }
    return { name, path, bytes: data.byteLength }
  }
  const placements = new Map<string,{ list: Matrix4[]; cellSize: number }>()
  await bake({
    site,
    mesh(surface, options) {
      const mesh: BakedMesh = bakeMesh(surface, options?.authored ? [0] : [0,1,2,3], write)
      if (options?.repeated) {
        if (options.authored) mesh.authored = true
        else mesh.cells = []
        placements.set(mesh.name,{ list: [], cellSize: options.cellSize ?? 96 })
      } else bounds.union(boxOf(mesh).translate(new Vector3(...mesh.position)))
      manifest.meshes.push(mesh)
    },
    place(name, transforms) {
      const batch = placements.get(name)
      if (!batch) throw new Error('Unknown repeated mesh ' + name)
      for (const transform of transforms) batch.list.push(transform.clone())
    },
    silhouette(surface) {
      if (manifest.silhouette.chunks.length) throw new Error('Duplicate silhouette for ' + id)
      const { position, lods } = bakeMesh(surface, [0], write)
      manifest.silhouette = { position, chunks: lods[0] }
    },
    collider(name, geometry) {
      const xyz = (geometry.index ? geometry.toNonIndexed() : geometry).getAttribute('position')
      const data = Float32Array.from(xyz.array, x => Math.round(x / step) * step)
      const size = Math.floor(unitLimit / 36) * 9
      for (let i = 0; i < data.length; i += size)
        manifest.colliders.push(write(name, data.slice(i, i + size).buffer))
    },
    texture(name, width, height, rgba) {
      for (let y = 0; y < height; y += 500) for (let x = 0; x < width; x += 500) {
        const w = Math.min(width - x, 500), h = Math.min(height - y, 500)
        const data = new Uint8Array(w*h*4)
        for (let j = 0; j < h; j++) {
          const start = ((y+j)*width + x)*4
          data.set(rgba.subarray(start, start + w*4), j*w*4)
        }
        manifest.textures.push({ ...write(name, data.buffer), x, y, width: w, height: h })
      }
    },
  })

  for (const mesh of manifest.meshes) if (mesh.cells || mesh.authored) {
    const { list,cellSize } = placements.get(mesh.name)!
    if (!list.length) throw new Error('No placements for ' + mesh.name)
    if (mesh.authored) {
      const box=boxOf(mesh)
      for (const m of list) bounds.union(box.clone().applyMatrix4(m))
    } else place(site, mesh, list, cellSize, write, bounds)
  }
  const triangles = manifest.silhouette.chunks.reduce((n, c) => n+c.triangles, 0)
  if (!triangles || triangles > 1500) throw new Error('Invalid silhouette for ' + id)
  const names = new Set(manifest.meshes.map(mesh => mesh.name))
  if (bounds.isEmpty() || names.size !== manifest.meshes.length) throw new Error('Invalid meshes for ' + id)
  for (const [location,anchor] of Object.entries(site.owns)) {
    const landmark = manifest.anchors[anchor]?.landmark
    if (!landmark || !names.has(landmark)) throw new Error('Missing landmark for ' + location + ' at ' + anchor)
  }
  for (const fact of site.must) {
    const required = fact.evidence === 'geometry' ? [fact.name] : fact.evidence === 'count' ? fact.names : []
    if (!required.every(name => names.has(name))) throw new Error('Missing geometry for ' + fact.text)
  }
  manifest.bounds = { min: bounds.min.toArray(), max: bounds.max.toArray() }
  writeFileSync(file, JSON.stringify(manifest))
  record(cache,key,[file,...Array.from(paths.values(), path => out + '/' + path)])
  return true
}
