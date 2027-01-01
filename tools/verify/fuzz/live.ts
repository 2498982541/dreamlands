import { manual } from '../routes/control.ts'
import assert from 'node:assert/strict'
import { enterPlay } from '../browser.ts'
import { nodeCheck } from '../node.ts'

export async function live() {
  // The software renderer no longer loads a site in time: the card does.
  await nodeCheck('Fuzz live',{ modules:['routes/live','fuzz/presentation'].map(n=>'/tools/verify/'+n+'.ts') },async (page,url) => {
    await manual(page)
    await page.goto(url+'?fixture=_fixture&w=240&h=135')
    await page.waitForFunction(() => window.__READY__,null,{ polling:100,timeout:300000 })
    await enterPlay(page)
    await page.keyboard.press('g')
    await page.keyboard.down('e')
    const { rise,resets,landing,colliders } = await page.evaluate(async () => {
      const { game,draw } = window.dreamlands
      const { sim } = game!
      const initial = sim.position.y
      let resets = 0
      for (let i=0; i<180; i++) {
        game!.advance(1/60)
        if (!sim.velocity.y) resets++
      }
      const rise = sim.position.y-initial
      const r = sim.world.routes.find(r => r.id==='sunken-city')!
      const [x,y,z] = r.segments[0].exit.position
      sim.frame = 'surface'
      sim.settings.travel.free = false
      sim.vehicle = sim.vehicles.find(v => v.home==='sunken-city')!
      sim.mode = 'aboard'
      sim.position.set(...r.segments[0].entry.position)
      sim.velocity.setScalar(0)
      const live='/tools/verify/routes/live.ts'
      const {prepare}=await import(live)
      await prepare()
      sim.depart()
      for (let i=0; i<2400 && sim.journey; i++) game!.advance(1/60)
      if (sim.journey || sim.position.x!==x || sim.position.y!==y || sim.position.z!==z)
        throw new Error('missing game terrain or collision set')
      sim.position.y += .5
      for (let i=0; i<120; i++) game!.advance(1/60)
      const landing = sim.position.y
      if (landing!==y || sim.frame!=='surface') throw new Error('missing game terrain or collision set')
      const e = game!.stream.entries.find(e => e.site.id==='_fixture')!
      // Finish the first surface frame before timing the fixture's disk load.
      game!.chase.step(sim,false)
      draw(0)
      const gl = window.dreamlands.graph.renderer.getContext()
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
      sim.position.copy(e.origin)
      const deadline = performance.now()+15000
      await prepare(['_fixture'])
      if (performance.now()>deadline) throw new Error('fixture timeout')
      const colliders = sim.world.contact.solids.some(s => s.colliders===e.stream.colliders && s.colliders.length)
      return { rise,resets,landing,colliders }
    })
    assert.ok(rise>119 && rise<123 && !resets,'Gate ascent '+rise+' resets '+resets)
    assert.ok(landing<0 && colliders,'missing game terrain or collision set')
    console.log('Live Gate ascent',rise,'m, resets',resets,'seabed',landing,'m, streamed BVH connected')
    const result = await page.evaluate(async () => {
      const path = '/tools/verify/fuzz/presentation.ts'
      return (await import(path)).presentation()
    })
    console.log('Celephais reveal, Ulthar anchors, Hatheg presentation',result)
    assert.ok(result.distance>80 && result.count===5 && result.ms<=.3)
    await page.evaluate(async () => {
      const { game,graph,ui,events } = window.dreamlands
      const { pass } = ui!.sight
      if (!graph.passes.includes(pass)) throw Error('Missing sight pass')
      await game!.dispose()
      events.emit('event',{site:'ui',name:'wake'})
      if (graph.passes.includes(pass) || game!.sim.mode==='waking') throw Error('Disposed game still listening')
      graph.dispose()
      graph.renderer.dispose()
    })
  })
}
