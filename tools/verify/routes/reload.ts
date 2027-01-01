import assert from 'node:assert/strict'
import { enterPlay } from '../browser.ts'
import type { Page } from 'playwright-core'

export async function reload(page: Page) {
  const before = await page.evaluate(async () => {
    const file = '/tools/verify/routes/live.ts'
    return (await import(file)).stopOnStair()
  })
  await page.reload()
  await page.waitForFunction(() => window.__READY__,null,{ polling:100,timeout:600_000 })
  const restored = await page.evaluate(() => {
    const { game,state } = window.dreamlands
    const { sim } = game!
    const authority = sim.authority
    for (let i=0; i<30; i++) game!.advance(1/60)
    return { authority,visited:state.visited.has('ulthar'),scene:state.scenes.has(3),
      horse:sim.vehicles[0].position.toArray(),position:sim.position.toArray(),metres:sim.journey!.distance }
  })
  assert.deepEqual(restored,{ ...before,authority:'path',visited:true,scene:true })
  await enterPlay(page) // the title waits for any key
  await page.keyboard.down('w')
  const metres = await page.evaluate(() => {
    const game = window.dreamlands.game!
    for (let i=0; i<30; i++) game.advance(1/60)
    return game.sim.journey!.distance
  })
  await page.keyboard.up('w')
  assert.ok(metres>before.metres+1)
  console.log('Restored horse and stopped stair',before.metres,'m, after 30 ticks',metres,'m')
}

export async function ownership(page: Page) {
  await page.evaluate(() => {
    const { game,state } = window.dreamlands
    game!.sim.wake()
    for (let i=0; i<65; i++) game!.advance(1/60)
    state.visited.delete('enchanted-wood')
    state.scenes.delete(2)
  })
  await page.route('**/src/regions/_fixture/site.ts',async request => {
    const response = await request.fetch()
    const body = await response.text()+"\nsite.owns['enchanted-wood']='approach'\n"
    await request.fulfill({ response,body })
  },{ times:1 })
  // The wood's exit is preloaded from the stair on: hold its files until the departure.
  let release!: () => void
  const departed = new Promise<void>(resolve => release = resolve)
  await page.route('**/sites/_fixture/**',async request => {
    await departed
    await request.continue()
  })
  await page.reload()
  await page.waitForFunction(() => window.__READY__,null,{ polling:100,timeout:600_000 })
  // The way down from the Gate is walked now, with no departure: Koth's stair is the passage into the wood.
  const arrivals = await page.evaluateHandle(() => {
    const { game,events } = window.dreamlands
    const arrivals: string[] = []
    events.on('visit',e => { if (e.first && e.place==='enchanted-wood') arrivals.push(e.place) })
    const { sim,stream } = game!
    sim.frame = 'underworld'
    sim.mode = 'walk'
    sim.position.set(...sim.world.routes.find(r => r.id==='koth')!.segments[0].entry.position)
    game!.reset()
    sim.depart()
    const fixture = stream.entries.find(e => e.site.id==='_fixture')!
    if (!fixture.stream.pinned || fixture.stream.collisionReady) throw new Error('missing pending endpoint')
    return arrivals
  })
  release()
  const result = await page.evaluate(async arrivals => {
    const { game,state } = window.dreamlands
    const { sim,stream } = game!
    const fixture = stream.entries.find(e => e.site.id==='_fixture')!
    const path = '/tools/verify/routes/capture.ts'
    await (await import(path)).ready()
    return { active:sim.authority,loaded:fixture.stream.colliders.length,
      landing:sim.journey!.route.segments.at(-1)!.exit.position,origin:fixture.origin.toArray(),
      early:arrivals.length+Number(state.visited.has('enchanted-wood')) }
  },arrivals)
  await page.unroute('**/sites/_fixture/**')
  assert.equal(result.active,'path')
  assert.ok(result.loaded && result.early===0 && result.landing[0]>result.origin[0])
  await enterPlay(page)
  await page.keyboard.down('w')
  const events = await page.evaluate(async arrivals => {
    const { game,graph,state } = window.dreamlands
    const { sim } = game!
    const deadline = performance.now()+900_000
    // The long stair streams as it goes: give the ground its turns.
    async function stream() {
      if (performance.now()>deadline) throw new Error('stair stalled at '+sim.position.toArray())
      game!.prepare()
      await new Promise(resolve => setTimeout(resolve,0))
      graph.gpu.queue.drain()
    }
    for (let t=0, after=0; after<120 && t<60_000; t++) {
      while (!game!.advance(1/60)) await stream()
      if (t%30===0) await stream()
      if (!sim.journey) after++
    }
    return { arrivals,frame:sim.frame,scene:state.scenes.has(2),visited:state.visited.has('enchanted-wood') }
  },arrivals)
  await page.keyboard.up('w')
  assert.deepEqual(events,{ arrivals:['enchanted-wood'],frame:'surface',scene:true,visited:true })
  console.log('Pinned async fixture exit, observed one Enchanted Wood visit and scene 2')
}
