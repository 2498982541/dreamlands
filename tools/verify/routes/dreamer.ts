import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { browserCheck } from '../browser.ts'

mkdirSync('build/shots/travel',{ recursive: true })
await browserCheck(async (page,url) => {
  await page.goto(url+'?shot=_fixture&w=300&h=360')
  await page.waitForFunction(() => window.__READY__)
  const { triangles, png } = await page.evaluate(async () => {
    const path = '/tools/verify/routes/sheet.ts'
    return (await import(path)).sheet()
  })
  writeFileSync('build/shots/travel/dreamer.png',Buffer.from(png,'base64'))
  console.log('Dreamer triangles',triangles)
  assert.ok(triangles > 0 && triangles <= 8000)
})
