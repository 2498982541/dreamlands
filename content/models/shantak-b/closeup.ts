import { browserCheck } from '../../../tools/verify/browser.ts'

// Box3 on a bare joint is empty. Use the same view aimed at the skull pivot.
const out = process.argv[2]
await browserCheck(async (page, url) => {
  await page.setViewportSize({ width: 960, height: 720 })
  await page.goto(url + 'tools/compare/page.html?asset=shantak&file=models/shantak/astra/model.glb')
  await page.waitForFunction(() => window.__READY__)
  for (const kind of ['clay', 'colour']) {
    await page.evaluate(colour => {
      const v = window.views.find(v => v.name === 'head')!
      window.draw({ ...v, node: undefined, at: [0, 6.9 / 22, 3.61 / 22] }, colour)
    }, kind === 'colour')
    await page.locator('canvas').screenshot({ path: out + '/skull-' + kind + '.png' })
  }
})
