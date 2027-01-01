import { heavy } from '../../heavy.ts'
import { manual } from './control.ts'
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { PNG } from 'pngjs'
import type { Page } from 'playwright-core'
import { browserCheck, type Slot } from '../browser.ts'
import { nodeCheck } from '../node.ts'
import { ownership, reload } from './reload.ts'
import { disk } from './disk.ts'
import { passages, proof } from './proof.ts'
import { connections } from './inventory.ts'
import type { capture } from './capture.ts'

const directory = 'build/shots/travel/'
mkdirSync(directory,{ recursive:true })
const chosen = process.argv.slice(2)
const captures=Object.entries(connections).flatMap(([id,c])=>c.reverse ? [id,id+'-forward',id+'-reverse'] : [id])
const parts=['proof','north','arrivals','stream','crew','reload','replay',...captures]
for (const name of chosen) assert.ok(parts.includes(name),'unknown routes check '+name)
async function routesToCheck() {
  using _slot = await heavy()
  return await (!chosen.length || chosen.includes('proof') || chosen.includes('replay') ? proof() : passages())
}
const routes = await routesToCheck()
const width = 480, height = 270

// The software renderer no longer draws the arrivals and the voyages in time: the card does.
// What rewrites the dev server's answers, or hands the page a whole recording, stays here.
const wanted=(name:string)=>!chosen.length || chosen.includes(name) || captures.includes(name) && chosen.includes(name.replace(/-(forward|reverse)$/,''))
const carded=['arrivals','crew',...captures].filter(wanted)
const local=['north','stream','reload','replay'].filter(wanted)
if (local.length) await browserCheck((page,url,slot) => {
  // A start takes minutes in software: every wait for the page allows it.
  page.setDefaultTimeout(600_000)
  return checks(page,url,slot,local)
})
if (carded.length) await nodeCheck('Routes',{ modules:['arrivals','live','capture'].map(n=>'/tools/verify/routes/'+n+'.ts'),timeoutSeconds:1500 },
  // No slot to give back: this machine only waits.
  (page,url) => checks(page,url,{ next:async()=>{} } as Slot,carded))

async function checks(page:Page,url:string,slot:Slot,parts:string[]) {
  const on=(name:string)=>parts.includes(name)
  await manual(page)
  if (on('north')) {
    await page.goto(url+'?w=320&h=180')
    await page.waitForFunction(() => window.__READY__,null,{ polling:100,timeout:600_000 })
    const origin = await page.evaluate(() => {
      const readyMs = performance.now()
      const { game,draw,viewpoint } = window.dreamlands
      const { sim,stream } = game!
      const p = sim.position.clone()
      sim.frame = 'surface'
      sim.position.set(0,430,680)
      const { triangles } = draw(0)
      const fixtures = stream.entries.filter(e => e.site.id.startsWith('_')).length
      sim.frame = 'threshold'
      sim.position.copy(p)
      return { readyMs,fixtures,triangles,site:viewpoint().site.id }
    })
    assert.ok(!origin.fixtures && origin.triangles<=2500000 && !origin.site.startsWith('_'))
    console.log('Gameplay origin',origin)
    const flight = await page.evaluate(async () => {
      const path = '/tools/verify/routes/north.ts'
      return (await import(path)).north()
    })
    console.log('North flight',flight)
    writeFileSync(directory+'north.json',JSON.stringify(flight,null,2))
  }
  if (on('arrivals')) {
    await slot.next()
    await page.goto(url+'?w=192&h=108')
    await page.waitForFunction(() => window.__READY__,null,{ polling:100,timeout:600_000 })
    const result = await page.evaluate(async () => {
      const path = '/tools/verify/routes/arrivals.ts'
      return (await import(path)).arrivals()
    })
    console.log('Stand-in approaches',result.walks,'arrival horizons',Object.keys(result.views).length)
    writeFileSync(directory+'arrivals.json',JSON.stringify(result,null,2))
  }
  if (!parts.some(name=>name!=='north' && name!=='arrivals')) return
  async function loadFixture() {
    await slot.next()
    await page.goto(url+'?fixture=_fixture&w='+width+'&h='+height)
    await page.waitForFunction(() => window.__READY__,null,{ polling:100,timeout:600_000 })
  }
  async function approach() {
    const remove = await disk(page)
    try {
      await loadFixture()
      return await page.evaluate(async () => {
        const path = '/tools/verify/routes/border.ts'
        return (await import(path)).border()
      })
    } finally {
      remove()
    }
  }
  if (on('stream')) {
    const { peak,images,normal,starved,bytes } = await approach()
    const strip = new PNG({ width:width*3,height })
    for (const [i,png] of images.entries())
      PNG.bitblt(PNG.sync.read(Buffer.from(png,'base64')),strip,0,0,width,height,i*width,0)
    writeFileSync(directory+'stream.png',PNG.sync.write(strip))
    console.log('55 m/s disk approach',bytes,'bytes, peak',peak,'holds',normal,'starved holds',starved)
    await slot.next()
    await page.reload()
    await page.waitForFunction(() => window.__READY__,null,{ polling:100,timeout:600_000 })
    assert.deepEqual(await page.evaluate(() => {
      const {stream}=window.dreamlands.game!.stream.entries.find(e=>e.site.id==='_fixture')!
      return [stream.lod,stream.collisionReady,stream.state]
    }),[2,true,'active'],'distant fixture residency')
  } else await loadFixture()
  if (on('crew')) {
    console.log('Browser crew to Inganok',await page.evaluate(async () => {
      const path = '/tools/verify/routes/live.ts'
      return (await import(path)).crew()
    }))
  }
  for (const route of routes) {
    for (const reverse of connections[route.id].reverse ? [false,true] : [false]) {
      if (!on(route.id+(reverse ? '-reverse' : '-forward')) && !on(route.id)) continue
      await slot.next()
      const name = route.id+(reverse ? '-reverse' : '')
      // The pictures stay in the page and come one at a time: together they are too much for one answer.
      const { shots,result,missing }: Awaited<ReturnType<typeof capture>> = await page.evaluate(async ({ id,reverse }) => {
        const path = '/tools/verify/routes/capture.ts'
        const { shots,...rest } = await (await import(path)).capture(id,reverse)
        Reflect.set(window,'__shots',shots.map((s:{png:string})=>s.png))
        return { ...rest,shots:shots.map((s:{png:string})=>({ ...s,png:'' })) }
      },{ id:route.id,reverse })
      for (const [i,shot] of shots.entries()) shot.png = await page.evaluate(i => Reflect.get(window,'__shots')[i] as string,i)
      const cols = Math.min(3,shots.length)
      const sheet = new PNG({ width:width*cols,height:height*Math.ceil(shots.length/cols) })
      for (const [i,shot] of shots.entries()) {
        const image = PNG.sync.read(Buffer.from(shot.png,'base64'))
        let sum = 0, squares = 0
        for (let p=0; p<image.data.length; p+=4) {
          const l = .2126*image.data[p]+.7152*image.data[p+1]+.0722*image.data[p+2]
          sum += l
          squares += l*l
        }
        const count = width*height
        assert.ok(squares/count-(sum/count)**2>1,'blank frame '+name+' '+shot.metres)
        PNG.bitblt(image,sheet,0,0,width,height,i%cols*width,Math.floor(i/cols)*height)
      }
      writeFileSync(directory+name+'.png',PNG.sync.write(sheet))
      const frames = shots.map(({ png,...info }) => info)
      writeFileSync(directory+name+'.json',JSON.stringify({ result,frames },null,2))
      assert.deepEqual(missing,[],name+' missing '+missing.join(','))
      console.log('Captured',name,shots.length,'frames',Math.max(...frames.map(f => f.triangles)),'peak triangles')
    }
  }
  if (on('reload')) {
    const before = await page.evaluate(async () => {
      const path = '/tools/verify/routes/border.ts'
      return (await import(path)).saveJourney()
    })
    await slot.next()
    await page.reload()
    await page.waitForFunction(() => window.__READY__,null,{ polling:100,timeout:600_000 })
    const after = await page.evaluate(() => {
      const { sim } = window.dreamlands.game!
      return { frame:sim.frame,position:sim.position.toArray(),travel:sim.snapshot() }
    })
    assert.deepEqual(after,before)
    console.log('Reloaded',after.frame,after.travel.journey)
    await slot.next()
    await reload(page)
    await slot.next()
    await ownership(page)
  }
  if (on('replay')) {
    const recording = JSON.parse(readFileSync(directory+'flight.json','utf8'))
    await page.addInitScript(path => { window.__BENCHMARK__ = path },recording)
    await slot.next()
    await page.reload()
    await page.waitForFunction(() => window.__READY__,null,{ polling:100,timeout:600_000 })
    const probe = await page.evaluate(async () => {
      const { game,draw,graph } = window.dreamlands
      const player = game!.benchmark.player!
      let cpu = 0
      const deadline = performance.now()+20000
      // A turn held for ground still streaming plays no sample: go on until the recording is through.
      while (!player.done) {
        const begin = performance.now()
        const played = game!.advance(1/60)
        game!.prepare()
        cpu += performance.now()-begin
        if (!played || game!.stream.entries.some(e => e.stream.pending)) {
          if (performance.now()>deadline) throw new Error('flight streaming timeout')
          await new Promise(resolve => setTimeout(resolve,10))
          if (graph.gpu.queue.drain()>2000000) throw Error('replay upload budget')
        }
      }
      const ms = cpu/1800
      draw(0)
      const e = game!.stream.entries.find(e => e.site.id==='_fixture')!
      game!.sim.position.copy(e.origin).z += 2000
      game!.prepare()
      game!.sim.position.copy(e.origin)
      game!.prepare()
      if (!e.stream.pending) throw new Error('no outstanding request')
      await game!.dispose()
      return { done:player.done,ms,live:e.stream.colliders.length,roots:window.dreamlands.scene.children.length }
    })
    assert.equal(probe.live+probe.roots,0)
    assert.ok(probe.done && probe.ms<=1.5,'replay '+JSON.stringify(probe))
    console.log('Replayed 30 s in browser, simulation ms/step',probe.ms)
  }
}
