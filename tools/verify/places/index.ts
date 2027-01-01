import { browserCheck } from '../browser.ts'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import { verifyArrivals, verifyLocation, verifyRelief } from './landmarks.ts'
import type { FrameId } from '../../../src/core/frames.ts'
import world from '../../../docs/world/locations.json' with { type: 'json' }
import { readSite, siteIds } from '../../bake/sites.ts'
import { directory, shots } from '../shots/run.ts'

const subset = process.argv.slice(2)
const sites = await Promise.all(siteIds.filter(id => !id.startsWith('_') || subset.includes(id)).map(readSite))
const owners = new Map<string, string>()
for (const site of sites) for (const id of Object.keys(site.owns)) {
  assert.ok(!owners.has(id), 'Duplicate location ' + id)
  owners.set(id, site.id)
}
for (const id of subset) assert.ok(siteIds.includes(id) || world.locations.some(p => p.id === id), 'Unknown site or place ' + id)
const real = sites.filter(s => !subset.length || subset.includes(s.id) || Object.keys(s.owns).some(id => subset.includes(id)))
const proxies = world.locations.filter(p => !owners.has(p.id) && (!subset.length || subset.includes(p.id)))
const out = directory + '/places'
mkdirSync(out, { recursive: true })
const images = new Map<string, string>()
const failures: string[] = []
const record = (id: string, png: Buffer) => {
  const { data } = PNG.sync.read(png)
  let sum = 0, squares = 0
  for (let i = 0; i < data.length; i += 4) {
    const y = .2126 * data[i] + .7152 * data[i + 1] + .0722 * data[i + 2]
    sum += y
    squares += y * y
  }
  const n = data.length / 4
  if (squares / n - (sum / n) ** 2 <= 1) failures.push('Blank ' + id)
  writeFileSync(out + '/' + id + '.png', png)
  images.set(id, 'data:image/png;base64,' + png.toString('base64'))
}

if (real.length) {
  verifyArrivals(real)
  const reports = await shots(real.map(s => s.id))
  for (const site of real) {
    const { id } = site
    const expected = id === '_fixture' ? { _fixture: 'centre' } : site.owns
    for (const [location, name] of Object.entries(expected)) {
      const samples = reports[id].flatMap(r => r.anchors).filter(a => a.name === name)
      assert.ok(samples.length && samples.every(a => a.frame === site.frame && a.error < .002), location + ' misplaced ' + name)
      if (id !== '_fixture') for (const a of samples) verifyLocation(location, a.frame, a.position)
      const share = Math.max(...samples.map(a => a.share))
      assert.ok(share > 0, location + ' invisible ' + name)
      const n = reports[id].findIndex(r => r.anchors.some(a => a.share === share && a.name === name))
      console.log(location, name, (100 * share).toFixed(3) + '%', Math.max(...samples.map(a => a.error)), 'm')
      record(location, readFileSync(directory + '/' + id + '-' + n + '.png'))
    }
  }
}

await browserCheck(async (page, base, slot) => {
  if (proxies.length) {
    await page.goto(base + 'world.html?w=320&h=180&samples=0')
    await page.waitForFunction(() => window.__READY__)
    const actual = await page.evaluate(() => window.relief.world.places.map(p => p.id))
    assert.deepEqual(actual, world.locations.filter(p => !owners.has(p.id)).map(p => p.id))
    for (const place of proxies) {
      await slot.next()
      const { image, ...visit } = await page.evaluate(async id => {
        const path = '/tools/verify/places/visit.ts'
        const module: typeof import('./visit.ts') = await import(path)
        return module.visit(id)
      }, place.id)
      const { id, frame, position, share, error, triangles, gl } = visit
      verifyLocation(id, frame as FrameId, position)
      verifyRelief(visit, failures)
      assert.ok(gl === 0 && error < .002 && triangles <= 1500, id + ' invalid ' + JSON.stringify(visit))
      if (!(share > 0)) failures.push(id + ' invisible')
      console.log(id, (share * 100).toFixed(3) + '%', triangles, 'triangles')
      record(id, Buffer.from(image.split(',')[1], 'base64'))
      writeFileSync(out + '/' + id + '.json', JSON.stringify(visit, null, 2))
    }
    await page.evaluate(() => {
      const { world, graph } = window.relief
      world.dispose()
      graph.dispose()
      if (Object.values(graph.gpu.queue.memory).some(n => n !== 0)) throw Error('World memory leak')
      graph.renderer.dispose()
    })
  }
  const entries = [...images].filter(([id]) => subset.length || id !== '_fixture').map(([id, image]) => ({ image, label: world.locations.find(l => l.id === id)?.en ?? id }))
  for (let i = 0; i < entries.length; i += 24) {
    const sheet = await page.evaluate(async items => {
      const canvas = document.createElement('canvas')
      canvas.width = 320 * 4
      canvas.height = 208 * Math.ceil(items.length / 4)
      const c = canvas.getContext('2d')!
      c.fillStyle = '#151c28'
      c.fillRect(0, 0, canvas.width, canvas.height)
      c.font = '15px sans-serif'
      c.fillStyle = '#f0e7d7'
      for (const [n, item] of items.entries()) {
        const im = new Image()
        im.src = item.image
        await im.decode()
        const x = (n % 4) * 320, y = Math.floor(n / 4) * 208
        c.drawImage(im, x, y, 320, 180)
        c.fillText(item.label, x + 8, y + 199, 300)
      }
      return canvas.toDataURL()
    }, entries.slice(i, i + 24))
    writeFileSync(out + '/sheet-' + (1 + i / 24) + '.png', Buffer.from(sheet.split(',')[1], 'base64'))
  }
})
if (!subset.length) for (const { id } of world.locations) assert.ok(images.has(id), 'Missing ' + id)
assert.deepEqual(failures, [])
