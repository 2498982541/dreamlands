import assert from 'node:assert/strict'
import { globSync, mkdirSync, statSync, writeFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import { siteIds, readSite } from '../../bake/sites.ts'
import { browserCheck } from '../browser.ts'
import { trace } from './cpu.ts'
import { instrument } from './transfers.ts'
import { limits, verifyProbe, type Report } from './budget.ts'

export const directory = 'build/shots'

function checkImage(bytes: Buffer) {
  const { data, width, height } = PNG.sync.read(bytes)
  assert.equal(width,1280)
  assert.equal(height,720)
  let sum = 0, squares = 0
  for (let i=0; i<data.length; i+=4) {
    const luma = (data[i]*.2126 + data[i+1]*.7152 + data[i+2]*.0722)
    sum += luma
    squares += luma*luma
  }
  const count = width*height
  assert.ok(squares/count - (sum/count)**2 > 1,'Blank screenshot')
}

function checkFrame(report: Report, benchmark: boolean) {
  assert.deepEqual(report.size,benchmark ? [2560,1440] : [1280,720])
  assert.deepEqual(report.sites,siteIds)
  assert.deepEqual(report.runtimes,siteIds)
  assert.equal(report.error,0)
  assert.equal(report.state,'active')
  assert.ok(report.budget.passes.visibility.triangles > 0 && report.budget.passes.colour.triangles > 0)
  if (report.probe) verifyProbe(report.probe)
}

export async function shots(ids: string[], benchmark = false, views:string[]=[]) {
  mkdirSync(directory, { recursive: true })
  const assetBytes = globSync('build/assets/**/*', { withFileTypes: true })
    .filter(entry => entry.isFile()).reduce((sum, entry) => sum + statSync(entry.parentPath + '/' + entry.name).size,0)
  const reports: Record<string,Report[]> = {}
  const violations: string[] = []
  const missing = new Set(views)
  await browserCheck(async (page, base, slot) => {
    await page.addInitScript(instrument)
    let first = true
    for (const id of ids) {
      assert.ok(siteIds.includes(id),'Unknown site ' + id)
      const site = await readSite(id)
      reports[id] = []
      for (const n of site.views.keys()) {
        if (views.length && !views.includes(site.views[n].name)) continue
        await slot.next()
        missing.delete(site.views[n].name)
        const name = id + '-' + n
        await page.goto(base + '?shot=' + id + '&view=' + n + '&w=1280&h=720')
        await page.waitForFunction(() => window.__READY__,undefined,{timeout:90000})
        const png = await page.screenshot({ timeout: 90000, path: directory + '/' + name + '.png' })
        checkImage(png)
        const finish=await trace(page)
        const report: Report = await page.evaluate(async ({ first, benchmark }) => {
          const path = '/tools/verify/shots/diagnostics.ts'
          const diagnostics = await import(path)
          return diagnostics.inspect(first,benchmark)
        }, { first, benchmark })
        await finish([...report.streaming,report.budget])
        first = false
        const checks = limits(report, assetBytes)
        for (const [item,[value,max]] of Object.entries(checks))
          if (!(value <= max)) violations.push(name + ' ' + item + ' ' + value + ' > ' + max)
        writeFileSync(directory + '/' + name + '.json',JSON.stringify({ ...report, checks },null,2))
        checkFrame(report,benchmark)
        if (id === '_fixture') {
          assert.ok(report.anchors.some(a => a.name === 'centre' && a.share > .01 && a.error < .002))
          assert.equal(report.colliders,1)
          assert.ok(report.transfers.some(t => t.textures >= 65536))
          assert.ok(report.transfers.some(t => t.buffers > 0))
          assert.ok(report.startup.buffers > 2_000_000)
        }
        if (id === '_fixture-city') assert.deepEqual(report.instances,{ block: 60000, spire: 60000 })
        if (id === '_fixture-wood') assert.deepEqual(report.instances,{ trunk: 20000, crown: 20000 })
        console.log(name, report.size, report.instances, Object.fromEntries(Object.entries(checks).map(([k,[v]]) => [k,+v.toFixed(3)])))
        if (report.timings) console.log('Readback-fenced ms',report.timings)
        reports[id].push(report)
        const released = await page.evaluate(async () => {
          const { stream, graph, scene } = window.dreamlands
          const release = stream.pin()
          if (stream.unload() || !stream.collisionReady) throw new Error('Lost pinned site')
          release()
          stream.dispose()
          graph.dispose()
          // Plants still being built when their place goes are handed back once their
          // programs have linked. The frame loop of the game does that; here it has stopped.
          const held = () => Object.values(graph.gpu.queue.memory).some(n => n !== 0)
          for (const until = performance.now()+240_000; held() && performance.now()<until;) {
            await new Promise(done => setTimeout(done,100))
            graph.gpu.queue.drain()
          }
          const kept = held()
          graph.renderer.dispose()
          return !kept && stream.colliders.length === 0 && scene.children.length === 0
        })
        assert.ok(released,'Site unload')
      }
    }
  })
  assert.deepEqual([...missing], [], 'Unknown views '+[...missing].join(', '))
  assert.deepEqual(violations, [], 'Budget failures ' + violations.join(', '))
  return reports
}
