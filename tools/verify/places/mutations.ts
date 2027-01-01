import { readBinary, writeBinary } from '../../bake/binary.ts'
import assert from 'node:assert/strict'
import { temporary } from '../scratch.ts'
import { writeFileSync } from 'node:fs'
import { browserCheck } from '../browser.ts'
import { grids } from '../../../src/terrain/field.ts'
import { verifyLocation, verifyRelief } from './landmarks.ts'
import { checkSeams } from './seams.ts'

const scratch = temporary('places')
const { minX, minZ, width } = grids.surface
await browserCheck(async (page, url, slot) => {
  const flat = readBinary('build/assets/world/surface.bin')
  for (let z = 296; z < 1496; z += 8) for (let x = 600; x < 1800; x += 8)
    flat.writeUInt16LE((3000 + 20) * 8, 4 * ((z - minZ) / 8 * width + (x - minX) / 8))
  writeBinary(scratch + '/flat.bin', flat)

  async function load() {
    await slot.next()
    await page.goto(url + 'world.html?w=65&h=65&samples=0')
    await page.waitForFunction(() => window.__READY__)
  }
  async function visit(id: string) {
    return page.evaluate(async id => {
      const path = '/tools/verify/places/visit.ts'
      const module: typeof import('./visit.ts') = await import(path)
      window.relief.graph.setSize(320, 180)
      return module.visit(id)
    }, id)
  }
  // Mutate Vite's emitted module in scratch. Reload the real entry point
  // for each case so both visibility and colour receive the change.
  async function change(name: string, file: string, from: string, to: string) {
    await page.route('**/' + file + '*', async route => {
      const original = await (await route.fetch()).text()
      const copy = original.replace(from, to)
      assert.ok(copy !== original, 'Mutation source changed ' + name)
      const path = scratch + '/' + name + '.js'
      writeFileSync(path, copy)
      await route.fulfill({ path, contentType: 'text/javascript' })
    })
    await load()
    await page.unrouteAll()
  }
  await load()
  assert.deepEqual(await checkSeams(page), [])
  for (const id of ['mt-aran', 'serannian']) {
    const baseline = await visit(id)
    verifyLocation(id, 'surface', baseline.position)
    const failures: string[] = []
    verifyRelief(baseline, failures)
    assert.deepEqual(failures, [])
  }
  await page.route('**/world/surface.bin', r => r.fulfill({ path: scratch + '/flat.bin' }))
  await load()
  const aran = await visit('mt-aran')
  const failures: string[] = []
  verifyRelief(aran, failures)
  assert.ok(failures.some(f => f.includes('Elevation mt-aran')))
  console.log('Rejected flat Aran', failures)
  await page.unrouteAll()
  await change('lower', 'src/terrain/places.ts', '? 8e3 :', '? 2000 :')
  const city = await visit('serannian')
  assert.throws(() => verifyLocation(city.id, 'surface', city.position), /Altitude serannian at 2000/)
  console.log('Rejected lowered Serannian', city.position)
  for (const [name, from, to] of [
    ['morph', 'float morph=smoothstep(r-21.,r-3.,max(dist.x,dist.y));', 'float morph=0.;'],
    ['normals', 'vec4 attr=groundAt(pos)', 'n=vec3(0.,1.,0.); vec4 attr=groundAt(pos)'],
    ['southeast crack', 'if(side==vec2(r-1.,r)) q.x+=1.;', 'if(false) q.x+=1.;'],
  ]) {
    await change(name, 'src/render/extensions/terrain.ts', from, to)
    const result = await checkSeams(page)
    assert.ok(result.includes(name), 'Missed ' + name)
    console.log('Rejected', name)
  }
})
