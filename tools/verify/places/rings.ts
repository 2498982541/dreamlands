import { readBinary, compress } from '../../bake/binary.ts'
import assert from 'node:assert/strict'
import { browserCheck } from '../browser.ts'
import { checkSeams } from './seams.ts'
import { levels, radius } from '../../../src/terrain/clipmap.ts'
import { readFileSync } from 'node:fs'
import { site } from '../../../src/regions/_fixture/site.ts'
import { patches } from '../../world/patches.ts'
import { grids, kinds, read, pageBytes } from '../../../src/terrain/field.ts'

const source = (id: string) => readBinary('build/assets/world/' + id + '.bin')
const base = { surface: source('surface'), moon: source('moon'), underworld: source('underworld'), sunset: source('sunset') }
const platform = {
  ...site, id: 'platform', yaw: Math.PI / 4, origin: [128, 10, 128] as const, terrain: {
    bounds: [-24, -24, 24, 24] as const, priority: 2, feather: 4,
    sample: () => ({ height: 30, ground: 'marble', wetness: 0, excluded: false }),
  }
}
const opening = {
  ...site, id: 'opening', yaw: 0, origin: platform.origin, terrain: {
    bounds: [-9, -9, 9, 9] as const, priority: 3, feather: 2,
    sample: (x: number, z: number, h: number) => ({ height: h + 5, ground: 'basalt', wetness: 1, excluded: x * x + z * z < 9 }),
  }
}
const border = {
  ...site, id: 'border', origin: [1200, 0, 930] as const, terrain: {
    ...site.terrain!, sample: (_x: number, _z: number, height: number) => ({ height, ground: 'stone', wetness: 0, excluded: false }),
  },
}
const distant = Array.from({ length: 20 }, (_, i) => ({
  ...border, id: 'distant' + i, origin: [4800 + i * 128, 0, 608] as const,
}))
const { atlas, data } = patches(base, [opening, platform, site, border, ...distant])
assert.equal(atlas.tiles.length, 25)
assert.ok(!atlas.owners.includes('_fixture'))

await browserCheck(async (page, url, slot) => {
  await page.goto(url + 'world.html?w=257&h=257&samples=0')
  await page.waitForFunction(() => window.__READY__)
  assert.deepEqual(await checkSeams(page), [])
  const report = await page.evaluate(({ levels, radius }) => {
    const { world, graph, draw, camera } = window.relief
    const gl = graph.renderer.getContext() as WebGL2RenderingContext
    const size = 257
    graph.setSize(size, size)
    const ids = new Uint32Array(size * size * 4)
    const distance = new Float32Array(4)
    camera.up.set(0, 0, -1)
    for (const group of world.root.children)
      for (const mesh of group.children) mesh.visible = mesh.name.startsWith('clipmap/')
    const holes: number[] = [], errors: number[] = []
    function probe(x: number, y: number, z: number, frame: 'surface' | 'underworld' | 'moon' | 'sunset') {
      // A ring that has just snapped keeps its old cells until its indices are uploaded.
      do draw([x, y, z], [0, -1, 0], frame, 90)
      while (graph.gpu.queue.pendingCount)
      graph.renderer.setRenderTarget(graph.buffers.visibility)
      gl.readBuffer(gl.COLOR_ATTACHMENT0)
      gl.readPixels(0, 0, size, size, gl.RGBA_INTEGER, gl.UNSIGNED_INT, ids)
      let n = 0
      for (let p = 0; p < ids.length; p += 4) if (!ids[p]) {
        // The ray must cross terrain if it is still inside land at the field floor.
        const u = (p / 4 % size + .5) * 2 / size - 1, v = (Math.floor(p / 4 / size) + .5) * 2 / size - 1
        if (frame !== 'surface' || world.sample(frame, x + (y + 3000) * u, z - (y + 3000) * v).hasGround) n++
      }
      holes.push(n)
      // A 257 px overview at 38 km maps one raster subpixel to metres.
      // Reproject the centre metre at the same eye without changing the LOD.
      graph.renderer.setRenderTarget(null)
      draw([x, y, z], [0, -1, 0], frame, 360 / Math.PI * Math.atan(12 / (y - world.sample(frame, x, z).height)))
      graph.renderer.setRenderTarget(graph.buffers.visibility)
      gl.readBuffer(gl.COLOR_ATTACHMENT1)
      gl.readPixels(128, 128, 1, 1, gl.RGBA, gl.FLOAT, distance)
      errors.push(Math.abs(y - distance[0] - world.sample(frame, x, z).height))
      graph.renderer.setRenderTarget(null)
    }
    // Keep the centre inside the finite chart at both snap parities.
    for (let l = 0; l < levels - 1; l++) {
      const s = 2 ** l, mid = 4 + Math.ceil(15800 / (2 * s)) * 2 * s
      for (const flip of [-1, 1]) {
        const x = mid + flip * .02, z = 4 + s - flip * .02
        probe(x, world.sample('surface', x, z).height + radius * s * 1.16, z, 'surface')
      }
    }
    probe(1193.3, 1271, 875.39, 'surface')
    probe(-1434.1, 300, 3417.7, 'surface')
    probe(-727.8, -2471, 1112, 'underworld')
    probe(873.2, 300, -522.65, 'moon')
    probe(-35.5, 165, 107.94, 'sunset')
    return { holes, errors, gl: gl.getError() }
  }, { levels, radius })
  console.log(report)
  assert.equal(report.gl, 0)
  assert.ok(report.holes.every(n => n === 0))
  assert.ok(Math.max(...report.errors) < .01)
  await page.evaluate(async()=>{
    const path='/tools/verify/places/queues.ts'
    await (await import(path)).queues()
  })
  await slot.next()
  await page.route('**/world/atlas.json', route => route.fulfill({ json: atlas }))
  await page.route('**/world/page-*.bin', route => {
    const n = Number(route.request().url().match(/page-(\d+)/)![1])
    return route.fulfill({ body: compress(data.subarray(n * pageBytes, (n + 1) * pageBytes)) })
  })
  const fixture = 'build/assets/sites/_fixture/'
  const manifest = JSON.parse(readFileSync(fixture + 'manifest.json', 'utf8'))
  await page.route('**/sites/opening/*', route => {
    const file = route.request().url().split('/').at(-1)!
    if (file === 'manifest.json') return route.fulfill({ json: { ...manifest, id: 'opening', origin: [128, 45, 128] } })
    return route.fulfill({ path: fixture + file })
  })
  await page.goto(url + 'world.html?w=65&h=65&samples=0')
  await page.waitForFunction(() => window.__READY__)
  const s = await page.evaluate(async () => {
    const path = '/tools/verify/places/stream.ts'
    const module: typeof import('./stream.ts') = await import(path)
    return module.stream()
  })
  const { samples } = s
  console.log('Pages', atlas.tiles.length, 'resident fields', s.fields, 'max unit/frame', s.maxUnit, s.maxFrame,
    'edge errors', s.edge.map(p => p.delta), 'opening', s.pending.distance, s.active.distance, s.removed.distance, s.closed.distance)
  assert.ok(s.gl === 0 && s.cached && s.ready && s.resident <= 9)
  assert.equal(s.shared, 4)
  assert.equal(s.after - s.renderer, s.fields)
  assert.equal(s.remaining, 0)
  assert.ok(s.memory > s.after && s.fields <= 80000000)
  assert.ok(s.maxUnit <= 1000000 && s.maxFrame <= 2000000)
  assert.ok(s.landing.hasGround && s.landing.height === -72 && s.up === 1)
  assert.deepEqual(s.evicted, s.before)
  assert.ok(!s.pending.sample.excluded && s.pending.delta < .01)
  assert.ok(s.hidden.sample.excluded && s.hidden.delta<.01)
  assert.ok(s.active.sample.excluded && s.active.distance > 0 && s.active.distance < 55)
  assert.ok(s.mask.sample.excluded && s.mask.distance === 0)
  assert.ok(!s.removed.sample.excluded && s.removed.delta < .01)
  assert.ok(!s.closed.sample.excluded && s.closed.delta < .01)
  assert.ok(s.edge.every(e => e.delta < .001))
  const original = (x: number) => read(base.surface, grids.surface, x, 128, kinds).height
  assert.equal(samples[1].sample.height, 45)
  assert.equal(samples[2].sample.height, 42.5)
  assert.equal(samples[3].sample.height, 40)
  assert.ok(samples[4].sample.height > original(159) && samples[4].sample.height < 40)
  assert.ok(Math.abs(samples[5].sample.height - original(164)) <= .0625)
  for (const { sample, delta } of samples) assert.ok(!sample.excluded && delta < .01)
})
