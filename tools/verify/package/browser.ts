import { heavy } from '../../heavy.ts'
import assert from 'node:assert/strict'
import { listen } from '../server.ts'
import { createServer } from 'node:http'
import type { Page } from 'playwright-core'
import { origin, serve } from '../../../electron/static.ts'
import { checkPage, requeuePaused, type Slot } from '../browser.ts'

async function play(page: Page, slot: Slot) {
  const start = performance.now()
  // Seconds of the game: this machine draws in software, a second of the clock may hold a single frame.
  const dreamt = async (seconds: number) => {
    const until = await page.evaluate(() => window.dreamlands.game!.sim.time)+seconds
    await page.waitForFunction(t => window.dreamlands.game!.sim.time>=t,until,{ timeout:600_000 })
  }
  await page.keyboard.down('w')
  await page.keyboard.down('Shift')
  // Longer, and the run ends over the first bend of the stair.
  await dreamt(6)
  await page.keyboard.up('Shift')
  await page.keyboard.press('g')
  await page.keyboard.down('e')
  await dreamt(12)
  await page.keyboard.up('e')
  await page.keyboard.up('w')
  await page.keyboard.press('Escape')
  const result = await page.evaluate(() => {
    const { game,graph,ui } = window.dreamlands
    return { seconds:game!.sim.time,position:game!.sim.position.toArray(),playing:ui!.playing,
      gl:graph.renderer.getContext().getError(),audio:ui!.audio.ctx.state }
  })
  console.log(result)
  assert.ok(!result.playing && result.seconds>0 && result.position[1]>5)
  assert.equal(result.gl,0)
  assert.equal(result.audio,'running')
  console.log('Played',((performance.now()-start)/1000).toFixed(1),'s')
  await requeuePaused(page,slot)
  await page.reload()
  await page.waitForFunction(() => window.__READY__,null,{ timeout:300_000 })
  assert.deepEqual(await page.evaluate(() => window.dreamlands.game!.sim.position.toArray()),result.position)
  await page.keyboard.press('Enter')
}

export async function web(minute: boolean) {
  using slot = await heavy()
  await using server = createServer(async (req,res) => {
    const range = req.headers.range
    const response = await serve('build/web',new Request(origin+req.url!.slice(1),{
      method:req.method,headers:range ? { Range:range } : {},
    }))
    res.writeHead(response.status,Object.fromEntries(response.headers))
    res.end(Buffer.from(await response.arrayBuffer()))
  })
  const url = await listen(server)
  await checkPage(async page => {
    const requests = new Set<string>()
    page.on('request',req => requests.add(req.url()))
    const failures: string[] = []
    page.on('response',res => { if (!res.ok()) failures.push(res.url()) })
    await page.setViewportSize({ width:640,height:360 })
    await page.goto(url)
    await page.waitForFunction(() => window.__READY__,null,{ timeout:300_000 }) // drawn in software here; the time to start is measured on the client's card
    assert.ok(await page.evaluate(() => crossOriginIsolated && isSecureContext))
    const audio = await page.evaluate(async () => {
      const file = window.dreamlands.ui!.audio.library.clips[0]
      const res = await fetch('/audio/'+file.audio,{ headers:{ Range:'bytes=0-3' } })
      return [res.status,await res.text(),res.headers.get('Content-Range')==='bytes 0-3/'+file.bytes]
    })
    assert.deepEqual(audio,[206,'OggS',true])
    await page.keyboard.press('Enter')
    if (minute) await play(page,slot)
    else {
      await page.keyboard.press('Escape')
      await page.click('[data-action=settings]')
      await requeuePaused(page,slot)
      await page.route('**/flight.json',async route => {
        const response = await route.fetch()
        const path = await response.json()
        assert.equal(path.seed,'p2-celephais-serannian-v2')
        assert.ok(path.samples.length>1800 && path.samples.some((s:{input:{depart:boolean}})=>s.input.depart))
        path.samples.length = 90
        await route.fulfill({ response,json:path })
      })
      await page.getByText('帧率测试').click()
      await page.waitForURL('**/?benchmark',{ waitUntil:'commit' })
      // The warm-up draws at 1440p, which takes the software renderer up to a minute. AC7 is timed by gpu:flight.
      await page.waitForFunction(() => window.__READY__,null,{ timeout:900_000 })
      await page.setViewportSize({ width:800,height:450 })
      await page.waitForSelector('#result',{ timeout:600_000 })
      const result = await page.innerText('#result')
      assert.match(result,/2560 × 1440/)
      assert.match(result,/SwiftShader/)
      assert.match(result,/最慢 1% 帧率/)
      assert.ok(await page.evaluate(() => window.dreamlands.game!.benchmark.player!.done))
      console.log('Short flight on SwiftShader',result)
    }
    assert.deepEqual([...requests].filter(r => !r.startsWith(url)),[])
    assert.deepEqual(failures,[])
    assert.ok([...requests].some(r => r.includes('sheets.worker-')))
    assert.ok([...requests].some(r => r.includes('binary.worker-')))
    console.log(requests.size,'local URLs, cross-origin isolated, audio range OK')
  })
}
