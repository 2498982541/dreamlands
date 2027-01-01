import { mkdirSync, writeFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import { mapToFrame } from '../../../src/core/coordinates.ts'
import catalog from '../../../docs/world/locations.json' with {type: 'json'}
import { browserCheck } from '../browser.ts'

const towns: Record<string, number[]> = {
  celephais: [-222, 92], ulthar: [0, 326], inganok: [-379, 157], baharna: [222, -92],
  hatheg: [110, -110], thran: [-379, 157], kiran: [170, -170], 'dylath-leen': [0, 240],
  sarkomand: [92, 222], 'ilek-vad': [-170, -170], olathoe: [0, 326], hlanith: [222, 92],
  thalarion: [379, -157], zar: [0, 155], 'sona-nyl': [0, 240],
}

// Four horizontal faces and the zenith, resampled at equal angular intervals.
function strip(faces: PNG[]) {
  const width = 2400, height = 640, image = new PNG({ width, height })
  for (let x = 0; x < width; x++) {
    const theta = 2 * Math.PI * (x / width - .5), n = Math.round(theta / (Math.PI / 2))
    const local = theta - n * Math.PI / 2
    for (let y = 0; y < height; y++) {
      const pitch = (height - y) * Math.PI * 2 / width - Math.PI / 10
      const top = Math.tan(pitch) > Math.cos(local)
      const face = faces[top ? 4 : (n + 4) % 4]
      const u = top ? Math.sin(theta) / Math.tan(pitch) : Math.tan(local)
      const v = top ? Math.cos(theta) / Math.tan(pitch) : -Math.tan(pitch) / Math.cos(local)
      const coord = (a: number) => Math.min(face.width - 1, Math.max(0, Math.floor((a + 1) * face.width * .5)))
      const k = (coord(u) + coord(v) * face.width) * 4
      image.data.writeUInt32LE(face.data.readUInt32LE(k), 4 * (y * width + x))
    }
  }
  return PNG.sync.write(image)
}

const out = 'build/shots/world'
mkdirSync(out, { recursive: true })
await browserCheck(async (page, url, slot) => {
  await page.goto(url + 'world.html?w=512&h=512&samples=0')
  await page.waitForFunction(() => window.__READY__)
  const names = process.argv.slice(2)
  for (const id of names.length ? names : Object.keys(towns)) {
    await slot.next()
    const { u, v } = catalog.locations.find(p => p.id === id)!
    const [dx, dz] = towns[id]
    const [a, , b] = mapToFrame('surface', u!, v!)
    const { eye, images } = await page.evaluate(([x, z]) => {
      const { world, draw, graph } = window.relief
      const eye: [number, number, number] = [x, Math.max(0, world.sample('surface', x, z).height) + 1.72, z]
      const images = []
      for (const [u, v, w] of [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 1, 0]]) {
        draw(eye, [u, v, w], 'surface', 90)
        images.push(graph.renderer.domElement.toDataURL())
      }
      return { eye, images }
    }, [a + dx, b + dz])
    writeFileSync(out + '/' + id + '.png', strip(images.map(data => PNG.sync.read(Buffer.from(data.split(',')[1], 'base64')))))
    writeFileSync(out + '/' + id + '.json', JSON.stringify({ eye, hour: 15, frame: 'surface' }))
    console.log(id, eye)
  }
})
