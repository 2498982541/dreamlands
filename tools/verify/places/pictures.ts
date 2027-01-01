import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import type { Vec3 } from '../../../src/core/frames.ts'
import { browserCheck } from '../browser.ts'

const views: Record<string, [Vec3, Vec3, number]> = {
  skai: [[-1154.16, 42.31, 3399.9], [-.96, -.23, .49], 15],
  oukranos: [[-2080, 63.35, 2626], [1, -.22, .4], 11],
  beach: [[591.4, 2.16, 1570], [-.22, -.18, 1], 16],
  cliff: [[729, 1.72, 850], [.45, .15, -1], 16],
  brink: [[-19482, -18, 8177], [.62, -.21, -1], 17],
  below: [[1488, -4, 6433], [.23, .84, -.49], 12],
  rings: [[-4135, 908, 3130], [-.07, -.29, 1], 17.6],
}
const dir = 'build/shots/world'
mkdirSync(dir, { recursive: true })
await browserCheck(async (page, url, slot) => {
  await page.goto(url + 'world.html?w=1024&h=576')
  await page.waitForFunction(() => window.__READY__)
  const names = process.argv.slice(2)
  for (const name of names.length ? names : Object.keys(views)) {
    await slot.next()
    const result = await page.evaluate(([eye, dir, hour]) => {
      const { graph, draw, world } = window.relief
      draw(eye, dir, 'surface', 61, hour)
      const ground = world.sample('surface', eye[0], eye[2]).height
      return { image: graph.renderer.domElement.toDataURL(), ground, error: graph.renderer.getContext().getError() }
    }, views[name])
    assert.equal(result.error, 0)
    console.log(name, 'bed', result.ground)
    writeFileSync(dir + '/fix-' + name + '.png', Buffer.from(result.image.split(',')[1], 'base64'))
  }
})
