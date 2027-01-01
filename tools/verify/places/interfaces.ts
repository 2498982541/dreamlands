import { readBinary, compress } from '../../bake/binary.ts'
import assert from 'node:assert/strict'
import { stableId } from '../../../src/core/random.ts'
import { browserCheck } from '../browser.ts'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { seaColumns, fallColumns, ocean, waterfall } from '../../../src/terrain/water.ts'
import { brink, grids } from '../../../src/terrain/field.ts'

const sheet = ocean(), lip = waterfall()
const edge = new Mesh(lip, new MeshBasicMaterial({ side: DoubleSide }))
const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
for (let k = 0; k < lip.attributes.position.count; k += fallColumns) {
  const j = k / fallColumns * seaColumns
  const x = lip.attributes.position.getX(k), z = lip.attributes.position.getZ(k)
  assert.ok(Math.abs(x - brink(z)) < .001 && x === sheet.attributes.position.getX(j))
  assert.ok(lip.attributes.position.getY(k) === sheet.attributes.position.getY(j))
}
ray.ray.origin.set(brink(8177.0432), 1, 8177.0432)
const height = ray.intersectObject(edge)[0].point.y
assert.ok(Math.abs(height) < .001)
console.log('Height at brink', height)

await browserCheck(async (page, url, slot) => {
  await page.goto(url + 'world.html?w=65&h=65&samples=0')
  await page.waitForFunction(() => window.__READY__)
  const loaded = await page.evaluate(() => performance.getEntriesByType('resource').map(r => new URL(r.name).pathname))
  assert.ok(loaded.includes('/world/objects.bin') && !loaded.includes('/src/terrain/proxies.ts'))
  assert.ok(loaded.every(path => !path.startsWith('/sites/_')))
  const report = await page.evaluate(async () => {
    const path = '/tools/verify/places/probes.ts'
    const { pixel }: typeof import('./probes.ts') = await import(path)
    const { world, graph, camera } = window.relief
    camera.up.set(0, 0, -1)
    const results = [
      [1488, 6433, 0], [-2080, 2656, 61.12], [-1152, 3424, 40.12], [-8320, 4640, 38.09],
    ].map(([x, z, y]) => {
      const water = world.water('surface', x, z)!
      const { level, depth, current: [u, v] } = water
      const above = pixel([x, y + 4, z], [0, -1, 0], 'surface', 8)
      const below = pixel([x, y - 1, z], [0, 1, 0], 'surface', 8)
      const immersed = world.update([x, y - 1, z], 'surface')
      const next = world.water('surface', x + 3 * u, z + 3 * v)!
      return {
        x, z, y, level, depth, above: above.id, below: below.id, immersion: immersed.zone, error: Math.abs(above.point.y - level),
        flow: above.flow.x * u + above.flow.z * v, grade: next.level - level,
      }
    })
    graph.uniforms.uWaveTime.value=1800
    const waves = (['surface','moon'] as const).map(frame => {
      const [x,z]=frame==='surface' ? [6000,7000] : [420,562]
      const {point,id}=pixel([x,4,z],[0,-1,0],frame,8)
      return {id,level:world.water(frame,x,z)!.level,visible:point.y}
    })
    const banks = [[-2080, 2638, 1], [-1152, 3407, 1], [940, 1570, 0], [792, 850, 0]].map(([x, z, river]) => {
      const h = Array.from({ length: 9 }, (_, i) =>
        world.sample('surface', x + (river ? 0 : i - 4), z + (river ? i - 4 : 0)).height)
      const bend = Math.max(...h.slice(1, -1).map((y, i) => Math.abs(h[i] + h[i + 2] - 2 * y)))
      const jump = Math.atan2(bend, 1)
      const level = world.water('surface', x, z)!.level
      return { jump, crosses: (h[0] - level) * (h[8] - level) < 0 }
    })
    const rings = world.root.getObjectByName('surface')!.children.filter(m => m.name.startsWith('clipmap/'))
    const buffers = new Set(rings.map(m => (m as import('three').Mesh).geometry.attributes.position))
    return { results, waves, banks, grids: buffers.size, dry: world.water('surface', 1200, 895), gl: graph.renderer.getContext().getError() }
  })
  console.log(report)
  assert.ok(report.gl === 0 && report.dry!.depth < 0)
  assert.equal(report.grids, 1)
  for (const [i,wave] of report.waves.entries()) {
    assert.equal(wave.id,stableId(i ? 'world/oil' : 'world/ocean'))
    assert.ok(Math.abs(wave.visible-wave.level)<.002)
  }
  for (const [i, bank] of report.banks.entries()) assert.ok(bank.crosses && bank.jump < [.012, .012, .04, .14][i])
  for (const [i, r] of report.results.entries()) {
    const id = stableId('world/' + (i ? 'rivers' : 'ocean'))
    assert.ok(r.depth > 1 && Math.abs(r.level - r.y) < .001 && r.error < .002 && r.above === id && r.below === id)
    assert.equal(r.immersion, 'seabed')
    if (i === 1 || i === 2) assert.ok(r.flow > .95 && r.grade < 0)
    else assert.equal(r.flow, 0)
  }

  await slot.next()
  const root = 'build/assets/world/'
  const field = readBinary(root + 'surface.bin'), { width, height } = grids.surface
  for (let i = 0; i < width * 256; i++) field[4 * i + 2] |= 128
  const night = Buffer.alloc(width * height / 16)
  for (let j = 0; j < 128; j++) night.fill(Math.min(255, (128 - j) * 4), j * width / 4, (j + 1) * width / 4)
  await page.route('**/world/surface.bin', route => route.fulfill({ body: compress(field) }))
  await page.route('**/world/nightfall.bin', route => route.fulfill({ body: compress(night) }))
  await page.route('**/src/terrain/view.ts*', async route => {
    const source = await (await route.fetch()).text()
    const prefix = 'import { install } from "/tools/verify/places/material.ts";\n'
    const create = 'const [world] ='
    assert.ok(source.includes(create))
    const body = prefix + source.replace(create, 'install(graph); ' + create)
    await route.fulfill({ body, contentType: 'text/javascript' })
  })
  await page.reload()
  await page.waitForFunction(() => window.__READY__)
  const test = await page.evaluate(async () => {
    const path = '/tools/verify/places/material.ts'
    const module: typeof import('./material.ts') = await import(path)
    return module.material()
  })
  console.log(JSON.stringify(test))
  assert.equal(test.gl, 0)
  assert.ok(!test.north.hasGround && test.north.nightfall === 1 && test.dusk.hasGround && Math.abs(test.dusk.nightfall - .5) < .02)
  assert.ok(test.dark && test.water === null && test.empty && test.space === 0 && test.east === 0)
  const [palette, kind, strata] = test.attributes
  assert.equal(palette, test.areas[0].weights.palette)
  assert.equal(kind, test.ground)
  const k = Math.floor((test.z + 14336) / 8) * width + Math.floor((test.x + 20480) / 8)
  assert.ok(Math.abs(strata - field[4 * k + 3] * Math.PI / 255) < .003)
  for (const { rgb, weights } of test.areas) {
    assert.ok(rgb.filter(c => c > 0).length <= 2)
    assert.ok(Math.hypot(rgb[0] - weights.carved, rgb[1] - weights.impasto, rgb[2] - weights.sublime) < .015)
  }
  assert.ok(test.areas.some(({ rgb }) => rgb.filter(c => c > .05).length === 2))
  assert.ok(test.chart[2] > .8)
  for (const [i, x] of [test.x, test.z].entries()) assert.ok(Math.abs(test.chart[i] - (x - Math.floor(x / 64) * 64)) < .3)
})
