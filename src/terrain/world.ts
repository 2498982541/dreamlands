import { loadBinary } from '../stream/binary.ts'
import { BufferAttribute, BufferGeometry, Color, RedFormat, DataTexture, LinearFilter, Group, Mesh, MeshBasicMaterial, Vector3, type Scene } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import type { Solid } from '../travel/collision.ts'
import type { FrameId, Vec3 } from '../core/frames.ts'
import { frames } from '../core/frames.ts'
import type { SiteDef } from '../core/site.ts'
import type { Drawable, MaterialFactory } from '../render/material.ts'
import { layers } from '../render/uniforms.ts'
import type { FrameGraph } from '../render/graph.ts'
import type { RealmId } from '../core/site.ts'
import { streamPages } from './pages.ts'
import { material } from '../render/extensions/terrain.ts'
import { water as waterMaterial } from '../render/extensions/water.ts'
import zones from '../../content/world/regions.json' with {type: 'json'}
import { coverage, grid, levels, ring } from './clipmap.ts'
import { grids, sampler, nightAt, smooth, mix, brink, type Atlas, type Land } from './field.ts'
import { shares } from './shares.ts'
import { reefKey } from './reefs.ts'
import { deckBody } from './decks.ts'
import { scenery } from '../render/realms/scenery.ts'
import { mountain } from '../regions/kadath/far.ts'
import { origin as kadath } from '../regions/kadath/plan.ts'
import { beacon, crown, fringe, paleLight, starlight, vapour } from './kadath.ts'
import { landmarks } from './places.ts'
import { offset } from '../routes/threshold/way.ts'
import { dawn } from '../regions/enchanted-wood/plan.ts'
import { ocean, waterfall, freshwater, pools, oil, waterQuery } from './water.ts'

const site: SiteDef = {
  id: 'world', frame: 'surface', zone: 'ground', scene: null, anchors: {}, owns: {}, origin: [0, 0, 0], yaw: 0,
  radius: 28000, views: [], must: [],
  realm: { id: 'impasto', inks: [0xd0c8bb, 0xbcb5ae], paper: 0xffffff, shadowFloor: .022 },
  light: {
    name: 'open', sky: true, sun: true, direct: 0xffe3b6, ambient: 0x839aca, horizon: 0xc6dce1,
    hazeDistance: 12700, time: { mode: 'clock' }
  },
}

async function binary(name: string) {
  return new Uint8Array(await loadBinary('/world/' + name + '.bin'))
}

export async function createWorld(graph: FrameGraph, scene: Scene, eye: Vec3, frame: FrameId) {
  const { gpu, materials } = graph
  const root = new Group(), position = new Vector3()
  root.name = 'world'
  const groups = new Map<FrameId, Group>()
  const descriptors = new Map<FrameId, SiteDef>()
  for (const id of Object.keys(frames) as FrameId[]) {
    const group = new Group()
    group.name = id
    root.add(group)
    groups.set(id, group)
    const zone = id === 'void' ? 'space' : 'ground'
    const realm = (zones.zones[id] as Record<string, (number | string)[]>)[zone][0] as RealmId
    const light = { ...site.light }
    if (id !== 'surface') light.time = { mode: 'fixed', hour: id === 'sunset' ? 17.65 : 9 }
    descriptors.set(id, { ...site, light, realm: { ...site.realm, id: realm }, frame: id, zone })
  }
  const [surface, underworld, moon, sunset, regions, night, atlas, objects, info, reefs] = await Promise.all([
    binary('surface'), binary('underworld'), binary('moon'), binary('sunset'), binary('regions'), binary('nightfall').then(bytes => {
      // The southern rows are constant daylight. Keep one black row for clamping.
      const width = grids.surface.width / 4
      return bytes.slice(0, (Math.floor(bytes.findLastIndex(b => b > 0) / width) + 2) * width)
    }),
    fetch('/world/atlas.json').then(r => r.json() as Promise<Atlas>),
    binary('objects'), fetch('/world/terrain.json').then(r =>
      r.json() as Promise<{ objects: Record<string, [number, number]> }>),
    fetch('/world/reefs.json').then(r => r.json() as Promise<number[]>).then(cells => new Set(cells)),
  ])
  const base = { surface, underworld, moon, sunset }
  const pages = await streamPages(graph, atlas)
  const sample = sampler(base, night, pages.data.length ? pages : undefined)
  gpu.ground.height = sample.height
  const catalogue = landmarks({ sample })
  const channels = freshwater(), { water,depth,waveTime } = waterQuery(sample, channels, regions, graph.uniforms.uWaveTime)
  // Shared grain belongs to the renderer and survives world disposal.
  const fieldBytes = surface.length + underworld.length + moon.length + sunset.length + regions.length + night.length + pages.data.length
  const textures: DataTexture[] = [], uploads: Promise<unknown>[] = []
  function texture(data: Uint8Array, width: number, linear = false) {
    const image = new DataTexture(data, width, data.length / 4 / width)
    if (linear) image.minFilter = image.magFilter = LinearFilter
    textures.push(image)
    uploads.push(gpu.texture(image, data.byteLength))
    return image
  }
  const dusk = new DataTexture(night, grids.surface.width / 4, night.length * 4 / grids.surface.width, RedFormat)
  dusk.minFilter = dusk.magFilter = LinearFilter
  textures.push(dusk)
  uploads.push(gpu.texture(dusk, night.byteLength))
  const area = texture(regions, grids.surface.width / 4, true)
  const { uRegionMap, uLayer, uRealm, uClimate } = graph.uniforms
  uRegionMap.value = area
  const fields = (frame: Land) => ({ frame, area, dusk, pages, base: texture(base[frame], grids[frame].width, frame==='surface') })
  const land = { surface: fields('surface'), underworld: fields('underworld'), moon: fields('moon'), sunset: fields('sunset') }
  graph.uniforms.uHeights.value=land.surface.base
  const meshes: Drawable[] = [], distant: (() => Promise<unknown>)[] = []
  function add(id: FrameId, name: string, geometry: BufferGeometry, factory: MaterialFactory) {
    const mesh: Drawable = new Mesh(geometry, new MeshBasicMaterial())
    mesh.name = name
    groups.get(id)!.add(mesh)
    meshes.push(mesh)
    const compile = () => gpu.mesh(mesh, { site: descriptors.get(id)!, factory })
    // No road leads from the first picture into another world within a minute. Its ground is
    // compiled last and holds up nothing, but still behind the title: the driver translates it
    // in one piece, and in play that was a frame of 850 ms.
    if (id === 'surface' || id === frame) uploads.push(compile())
    else {
      mesh.visible = false
      distant.push(() => { mesh.visible = true; return compile() })
    }
    return mesh
  }
  const share = shares(regions)
  const rings = new Map<FrameId, ((eye: Vector3) => void)[]>()
  for (const f of Object.values(land)) {
    const id = f.frame, test = coverage(id, base[id])
    const registered = materials[descriptors.get(id)!.realm.id]
    const updates = []
    for (let level = 0; level < (id === 'surface' ? levels : 9); level++) {
      const factory = material(position, f, 2 ** level, registered)
      const mesh = add(id, 'clipmap/' + level, grid(level === 0), factory)
      const open = id !== 'surface' ? [] : ['left', 'right'].map(side =>
        add(id, 'clipmap/' + level + '/' + side, mesh.geometry, material(position, f, 2 ** level, registered, true)))
      for (const part of [mesh, ...open]) part.frustumCulled = false
      updates.push(ring(mesh, level, grids[id].step / 2, test, gpu, open, share))
    }
    rings.set(id, updates)
    if (id === 'surface') {
      add(id, 'ocean', ocean(), waterMaterial('sea', f))
      add(id, 'brink', waterfall(), waterMaterial('fall', f))
    }
  }
  add('surface', 'quays', deckBody('surface')!.geometry, scenery)
  add('surface', 'rivers', channels, waterMaterial('river', land.surface))
  add('moon', 'oil', oil(), waterMaterial('oil', land.moon))
  add('underworld', 'pools', pools(), waterMaterial('lake', land.underworld))
  const { sites } = await import('../stream/registry.ts')
  const owned = new Set(Object.values(sites).filter(s => !s.id.startsWith('_')).flatMap(s => Object.keys(s.owns)))
  const proxies: Solid[] = []
  const places = catalogue.filter(p => !owned.has(p.id))
  for (const place of places) {
    if (!info.objects[place.id]) continue
    const [offset, length] = info.objects[place.id]
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(objects.buffer, 4 * offset, length), 3))
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(objects.buffer, 4 * (offset + length), length), 3))
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
    const sphere = geometry.boundingSphere!
    proxies.push({ frame:place.frame,origin:place.position,yaw:0,radius:sphere.radius+sphere.center.length(),
      colliders:[new MeshBVH(geometry,{ indirect:true })] })
    const mesh = add(place.frame, place.id, geometry, scenery)
    mesh.position.set(...place.position)
  }
  for (const [name,shape,look] of [['kadath',mountain(),scenery],['window',beacon(),paleLight],['crown',crown(),starlight],['fringe',fringe(),vapour]] as const)
    add('surface',name,shape,look).position.set(...kadath)
  await Promise.all(uploads)
  for (const compile of distant) void compile()
  scene.add(root)

  function realm(frame: FrameId, zone: string, x: number, z: number,
    result = { carved: 0, impasto: 0, sublime: 0, palette: 0 }) {
    if (frame === 'surface' && zone === 'ground') {
      const { minX, minZ, width, height } = grids.surface
      const u = (x - minX) / 32, v = (z - minZ) / 32
      const i = Math.floor(u - .5), j = Math.floor(v - .5)
      const offset = (i: number, j: number) => Math.min(height / 4 - 1, Math.max(0, j)) * width +
        4 * Math.min(width / 4 - 1, Math.max(0, i))
      const row = (b: number) => mix(regions[offset(i, b) + 3], regions[offset(i + 1, b) + 3], u - i - .5)
      const w = (mix(row(j), row(j + 1), v - j - .5) - 128) / 127
      result.carved = Math.max(0, -w)
      result.impasto = 1 - Math.abs(w)
      result.sublime = Math.max(0, w)
      result.palette = regions[offset(Math.floor(u), Math.floor(v)) + 2]
    } else {
      const [key, palette] = (zones.zones[frame] as Record<string, (string | number)[]>)[zone]
      // No day passes the watchers, not even above the clouds.
      const north = frame === 'surface' && zone === 'clouds' ? smooth((-z - 5900) / 900) : 0
      result.carved = Math.max(north, +(key === 'carved'))
      result.impasto = (1 - north) * +(key === 'impasto')
      result.sublime = (1 - north) * +(key === 'sublime')
      result.palette = Number(palette)
    }
    return result
  }
  const horizon = new Color(), direct = new Color(), greySky = new Color(0x87979b), space = new Color(0x0b142c)
  const weights = realm(frame, descriptors.get(frame)!.zone, eye[0], eye[2])
  function update(eye: Vec3, frame: FrameId, support=position) {
    position.set(...eye)
    // Below the gate the ground of the wood is already on its way.
    if (pages.data.length) {
      if (frame==='threshold') void pages.move('surface',support.x+offset.x,support.z+offset.z)
      else void pages.move(frame,support.x,support.z)
    }
    for (const [id, group] of groups) group.visible = id === frame
    groups.get(frame)!.position.copy(position).negate()
    rings.get(frame)?.forEach(move => move(position))
    const current = descriptors.get(frame)!
    const surface = frame === 'surface'
    const dark = frame === 'underworld' || frame === 'threshold'
    const stars = frame === 'void' || frame === 'moon'
    const west = surface ? smooth((3600 - eye[0] + brink(eye[2])) / 3100) : 0
    const dusk = surface ? nightAt(night, eye[0], eye[2]) : 0
    root.userData.nightfall = dusk
    const local = water(frame, eye[0], eye[2])
    const immersed = !!local && local.depth > 0 && eye[1] < local.level
    if (surface) current.zone = immersed ? 'seabed' : eye[1] >= 3000 ? 'clouds' : 'ground'
    realm(frame, current.zone, eye[0], eye[2], weights)
    // The wood darkens whoever stands under its roof. Above the crowns and past the last
    // arch the same trees lie in the light of the plain.
    const near = surface ? smooth((780 - Math.hypot(eye[0]+688, eye[2]-2703)) / 240) : 0
    const roof = near && smooth((112 - eye[1]) / 40) * (1 - dawn(eye[0], eye[2]))
    const canopy = weights.carved * near * roof, lit = weights.carved * near * (1 - roof)
    weights.carved -= lit
    weights.impasto += lit
    const overcast = surface ? weights.carved : 0
    current.realm.id = weights.carved > .5 ? 'carved' : weights.sublime > .5 ? 'sublime' : 'impasto'
    const fixed = Math.max(overcast, canopy, dusk)
    uLayer.value = layers[frame]
    uRealm.value.set(weights.carved, weights.impasto, weights.sublime)
    uClimate.value.set(dusk, canopy, west, +immersed)
    horizon.setHex(site.light.horizon).lerp(greySky, overcast).lerp(space, west).multiplyScalar(1 - dusk)
    const light = current.light
    light.sky = !dark && canopy < 1
    light.sun = !dark && !stars && !immersed && fixed < 1
    light.direct = direct.setHex(site.light.direct).multiplyScalar((1 - fixed) * (1 - west * .74)).getHex()
    light.ambient = dark ? 0x60779b : stars ? 0xafb3c4 : immersed ? 0x73c8ce :
      direct.setHex(site.light.ambient).multiplyScalar(1 - fixed * .79).getHex()
    light.horizon = immersed ? 0x104052 : stars ? 0x050512 : frame === 'sunset' ? 0xffb376 : horizon.getHex()
    const distance = mix(site.light.hazeDistance, 18500, overcast)
    light.hazeDistance = immersed ? 86 : dark ? 2450 : mix(distance, 27500, smooth((eye[1] - 1800) / 6200))
    return current
  }
  if (pages.data.length && frame!=='threshold') await pages.move(frame, eye[0], eye[2])
  update(eye, frame)
  function dispose() {
    graph.uniforms.uHeights.value=null
    uRegionMap.value = null
    uLayer.value = 0
    root.removeFromParent()
    pages.dispose()
    for (const mesh of meshes) mesh.material.dispose()
    for (const geometry of new Set(meshes.map(m => m.geometry))) geometry.dispose()
    for (const tex of textures) tex.dispose()
  }
  const reef = (x: number, z: number) => reefs.has(reefKey(x,z))
  return { sample, land:land.surface, water, depth, reef, waveTime, realm, update, dispose, places, proxies, root, fieldBytes, pages }
}
