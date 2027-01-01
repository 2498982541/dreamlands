import assert from 'node:assert/strict'
import { browserCheck } from '../browser.ts'
import type { paths } from './paths.ts'

const labs = ['carved','impasto','sublime','border','land']
const selected = process.argv.slice(2)
if (selected[0]==='gpu') {
  const { flights }=await import('./flight.ts')
  await flights(selected.slice(1))
  process.exit()
}
const failures: string[] = []
await browserCheck(async (page,url, slot) => {
  for (const name of selected.length ? selected : labs) {
    await slot.next()
    assert.ok(labs.includes(name))
    const land = name==='land'
    await page.goto(url+(land ? 'world.html?' : '?shot=_lab-'+name+'&')+'w=512&h=288')
    await page.waitForFunction(() => window.__READY__)
    if (name==='carved') {
      const error = await page.evaluate(async () => {
        const path = '/tools/verify/stability/tone.ts'
        return (await import(path)).toneError()
      })
      console.log('Worst hatch mean error %',error)
      assert.ok(error<=1.5)
    }
    const results: Awaited<ReturnType<typeof paths>> = await page.evaluate(async () => {
      const module = '/tools/verify/stability/paths.ts'
      const check = await import(module)
      return window.relief ? check.landPaths() : check.paths()
    })
    const rows = Object.groupBy(results,r => r.name)
    for (const [path,frames] of Object.entries(rows)) {
      const peak = Math.max(...frames!.map(r => r.displacement))
      const contrast = Math.max(...frames!.map(r => r.contrast))
      const drift = Math.max(...frames!.map(r => r.drift))
      console.log(name,path,'peak px, temporal RMS, drift %',...[peak,contrast,drift].map(v => v.toFixed(5)))
      for (const f of frames!) {
        assert.ok(f.count>=1000,'Insufficient overlap')
        if (path==='screen hatch') assert.ok(f.displacement>.35,'Screen-space hatch escaped detection')
        else if (!(f.displacement<=.35 && f.drift<=1.5 && Number.isFinite(f.contrast)))
          failures.push(name+' '+JSON.stringify(f))
      }
    }
    await page.evaluate(() => {
      const { graph } = window.relief ?? window.dreamlands
      if (window.relief) window.relief.world.dispose()
      else window.dreamlands.stream.dispose()
      graph.dispose()
      graph.renderer.dispose()
    })
  }
})
assert.deepEqual(failures,[])
