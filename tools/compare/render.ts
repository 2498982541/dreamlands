// node tools/compare/render.ts <asset> <file.glb> <out dir> [view…]   Same cameras and light for every maker.
import { mkdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { browserCheck } from '../verify/browser.ts'

const [asset, file, out, ...only] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
await browserCheck(async (page, url) => {
  await page.setViewportSize({ width: 960, height: 720 })
  await page.goto(`${url}tools/compare/page.html?asset=${asset}&file=${file}`)
  await page.waitForFunction(() => window.__READY__, null, { timeout: 60_000 })
  const names = (await page.evaluate(() => window.views.map(v => v.name))).filter(n => !only.length || only.includes(n))
  for (const kind of ['clay', 'colour'])
    for (const name of names) {
      await page.evaluate(([n, k]) => window.draw(window.views.find(v => v.name === n)!, k === 'colour'), [name, kind])
      await page.locator('canvas').screenshot({ path: `${out}/${name}-${kind}.png` })
    }
  for (const kind of ['clay', 'colour'])
    spawnSync('montage', [...names.map(n => `${out}/${n}-${kind}.png`), '-tile', '4x', '-geometry', '640x480+3+3', `${out}/sheet-${kind}.jpg`])
})
