import { Vector3 } from 'three'
import { EventBus } from '../../../src/core/events.ts'
import { openSite } from '../../../src/stream/site.ts'
import { sites, runtimes } from '../../../src/stream/registry.ts'
import { pixel } from './probes.ts'

export async function stream() {
  const { world, graph, camera, scene, draw } = window.relief
  const { gpu } = graph, sizes: number[] = [], frames: number[] = []
  const schedule = gpu.queue.schedule.bind(gpu.queue)
  gpu.queue.schedule = (...args) => { sizes.push(args[0]); return schedule(...args) }
  const group = world.root.getObjectByName('surface')!
  for (const m of group.children) m.visible = m.name.startsWith('clipmap/')
  camera.up.set(0, 0, -1)

  async function advance<T>(task: Promise<T>, x: number, z: number) {
    let done = false
    void task.then(() => { done = true })
    while (!done) {
      await new Promise(requestAnimationFrame)
      if (gpu.queue.pendingCount) frames.push(draw([x, 1100, z], [0, -1, 0], 'surface', 3).uploaded)
      // First programs wait their turn beside the uploads.
      else gpu.queue.drain()
    }
    return task
  }
  const before = world.sample('surface', 128, 128)
  // Cross the page corner while all four shared uploads are in flight.
  void world.pages.move('surface', 127, 127)
  await advance(world.pages.move('surface', 128, 128), 128, 128)
  const shared = world.pages.tags.filter(Boolean).length
  const ground = (x: number, z: number, y: number) => {
    const sample = world.sample('surface', x, z)
    const p = pixel([x, y, z], [0, -1, 0], 'surface', 1)
    return { sample, distance: p.distance, delta: Math.abs(sample.height - p.point.y) }
  }
  const samples = [0, 6, 8, 12, 31, 36].map(dx => ground(128 + dx, 128, 100))

  // Test-only site uses the orrery's real 4 m stone foot, streamed BVH and LODs.
  sites.opening = { ...sites._fixture, id: 'opening', origin: [128, 45, 128] }
  runtimes.opening = runtimes._fixture
  const site = openSite('opening', gpu, new EventBus())
  scene.add(site.root)
  site.rebase([128, 100, 128], 1)
  const first = world.pages.activate(site)
  first.release()
  const request = world.pages.activate(site)
  site.root.visible = false
  const pending = ground(128, 128, 100)
  await advance(Promise.all([first.ready,request.ready]), 128, 128)
  first.release()
  const hidden=ground(128,128,100)
  site.root.visible=true
  const owner=world.pages.owners.indexOf(site.id)
  world.pages.visible[owner>>5]|=1<<(owner&31)
  const active = ground(128, 128, 100)
  const ready = site.collisionReady && site.colliders.length > 0 && !site.unload()
  const memory = gpu.queue.memory.textures
  site.root.traverse(m => m.layers.set(1))
  const mask = ground(128, 128, 100)
  world.pages.visible.fill(0)
  site.root.removeFromParent()
  world.update([128, 100, 128], 'surface')
  const removed = ground(128, 128, 100)
  request.release()
  if (site.pinned) throw Error('Leaked replacement pin')
  const closed = ground(128, 128, 100)
  site.dispose()
  await advance(world.pages.move('surface', 1280, 968), 1280, 968)
  // At Aran’s 2.34 grade a 65 px readback quantises height by over a millimetre.
  graph.setSize(257,257)
  const edge = [1279.99, 1280, 1280.01].map(x => ground(x, 968, 1100))
  const evicted = world.sample('surface', 128, 128)
  const { light, realm } = world.update([810, 500, 443], 'surface')
  const next = world.update([810, 502, 443], 'surface')
  const after = gpu.queue.memory.textures
  world.dispose()
  const renderer = gpu.queue.memory.textures
  graph.dispose()
  return {
    samples, shared, before, pending, hidden, active, mask, removed, closed, evicted, ready, edge,
    cached: light === next.light && realm === next.realm, memory, fields: world.fieldBytes, after, renderer, remaining: gpu.queue.memory.textures,
    maxUnit: Math.max(...sizes), maxFrame: Math.max(...frames), gl: graph.renderer.getContext().getError(),
    resident: world.pages.tags.filter(Boolean).length,
    landing: world.sample('threshold', 3.5, 300), up: new Vector3(...samples[0].sample.normal).y,
  }
}
