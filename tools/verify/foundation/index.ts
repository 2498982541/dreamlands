import assert from 'node:assert/strict'
import { bands, samples } from '../../../content/world/waves.ts'
import { browserCheck } from '../browser.ts'
import { aoScale, cascades, ridgeSide } from '../../../src/render/light.ts'
import { domes } from '../../../src/render/clouds/dome.ts'
import { instrument } from '../shots/transfers.ts'

await browserCheck(async (page,base) => {
  await page.addInitScript(instrument)
  await page.goto(base+'?shot=_fixture&w=160&h=90')
  await page.waitForFunction(() => window.__READY__)
  const result = await page.evaluate(async () => {
    const path = '/tools/verify/foundation/contracts.ts'
    return (await import(path)).test()
  })
  console.log(result)
  assert.deepEqual(result.eyes,[['surface','ground',3.4],['surface','ground',1027.4]])
  assert.equal(result.updates,1)
  assert.ok(Math.abs(result.shift - 1) < 1e-6)
  assert.equal(result.clear,true)
  assert.deepEqual(result.state,[false,3,6,true])
  assert.deepEqual(result.loads,[1,1,1,1])
  assert.equal(result.bound,true)
  assert.ok(result.allocated > 2e6 && result.transferred === result.allocated)
  assert.ok(result.maxUpload <= 2e6)
  assert.equal(result.covered,103*45 + 15*15) // clipped back face and ordinary quad
  assert.equal(result.mismatch,0)
  assert.ok(result.contrast > .1)
  assert.equal(result.error,0)
  const maps=cascades.reduce((sum,{side},i)=>sum+side**2*3*(i===0?3:2),0)+ridgeSide**2*2
  const ao=2560*1440*(2+8/aoScale**2)
  assert.ok(maps+ao<=90_000_000)
  const waves=bands.length*8*(4*samples**2-1)/3
  assert.equal(result.targets,2560*1440*(80+8+24+64)+maps+ao+waves+domes.width*domes.height*domes.count*4+8)
  assert.equal(result.leaks,0)
})
