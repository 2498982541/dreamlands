import assert from 'node:assert/strict'
import { docks } from '../../../src/terrain/decks.ts'
import { site as home,leaving } from '../../../src/regions/old-boston/plan.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { site } from '../../../src/regions/olathoe/site.ts'
import { tower,pole } from '../../../src/regions/olathoe/plan.ts'
import { manual } from '../routes/control.ts'
import { enterPlay } from '../browser.ts'
import { nodeCheck } from '../node.ts'
import { crossings, matrix, preview } from './matrix.ts'
import { slots } from './slots.ts'

const part=process.argv[2]
if (part) assert.ok(['slots','matrix','fly','fades','sunset','landing','ice'].includes(part),'unknown save check '+part)
if (!part || part==='slots') await slots()
if (!part || part==='matrix') {
  preview()
  crossings()
  for (let i=0;i<3;i++) matrix('travel/'+i)
}

if(!part || part==='fly') await nodeCheck('Saves in flight',{ modules:[] },async (page, url) => {
  await page.goto(url + '?fly&w=400&h=225')
  await page.waitForFunction(() => window.__READY__,null,{polling:100,timeout:150000})
  const initial = await page.evaluate(() => {
    const { state, graph, eye } = window.dreamlands
    state.visited.add('celephais')
    state.heard.add('celephais-arrival')
    state.scenes.add(10)
    state.settings = {
      quality: 'low', language: 'en', travel: { free: true },
      narration: { automatic: false, voice: false, text: true },
    }
    return { samples: graph.buffers.colour.samples, position: eye.toArray(), settings: state.settings }
  })
  await page.keyboard.down('KeyW')
  await page.waitForFunction(p => Math.abs(window.dreamlands.eye.z - p[2]) > .1, initial.position)
  await page.keyboard.up('KeyW')
  await page.reload({waitUntil:'commit',timeout:150000})
  await page.waitForFunction(() => window.__READY__,null,{polling:100,timeout:150000})
  const restored = await page.evaluate(() => {
    const { state, graph, eye } = window.dreamlands
    return { ...state, visited: [...state.visited], heard: [...state.heard], scenes: [...state.scenes],
      position: eye.toArray(), samples: graph.buffers.colour.samples, language: document.documentElement.lang }
  })
  assert.equal(initial.samples,4)
  assert.equal(restored.samples,4)
  await page.goto(url+'?fly&w=400&h=225&tier=low')
  await page.waitForFunction(()=>window.__READY__,null,{polling:100,timeout:150000})
  assert.deepEqual(await page.evaluate(()=>{
    const {graph,state}=window.dreamlands
    return [state.settings.quality,graph.buffers.colour.samples,graph.buffers.colour.height]
  }),['low',0,150])
  assert.equal(restored.language,'en')
  assert.equal(restored.frame,'surface')
  assert.notDeepEqual(restored.position,initial.position)
  assert.deepEqual(restored.position,restored.pose.position)
  assert.ok(restored.hours > 8)
  assert.deepEqual(restored.settings,initial.settings)
  assert.deepEqual(restored.visited,['celephais'])
  assert.deepEqual(restored.heard,['celephais-arrival'])
  assert.deepEqual(restored.scenes,[10])
  console.log('Flight, reload, clock, discoveries, language, switches and 4x → 1x passed')
})

if(!part || part==='fades' || part==='sunset' || part==='landing' || part==='ice') await nodeCheck('Saves on the way',{ modules:['/tools/verify/routes/live.ts','/tools/verify/routes/capture.ts'] },async (page,url)=>{
  await manual(page)
  await page.goto(url+'?w=200&h=112')
  const ready=async()=>{
    await page.waitForFunction(()=>window.__READY__,null,{polling:100,timeout:150000})
    await enterPlay(page)
  }
  await ready()
  const saved=()=>page.evaluate(()=>{
    const {sim}=window.dreamlands.game!
    return JSON.stringify([sim.frame,sim.position,sim.snapshot()])
  })
  async function restore() {
    await page.keyboard.press('Escape')
    await page.click('[data-action=settings]')
    await page.click('[data-action=text]')
    const before=await saved()
    await page.reload({waitUntil:'commit',timeout:150000})
    await ready()
    assert.equal(await saved(),before)
  }
  if (!part || part==='ice') {
    const platform=localToFrame(site,tower)
    const city=await page.evaluate(async at=>{
      const {sim,stream}=window.dreamlands.game!
      sim.frame='surface'
      sim.position.set(...at)
      const path='/tools/verify/routes/live.ts'
      await (await import(path)).prepare(['olathoe'])
      return stream.entries.find(e=>e.site.id==='olathoe')!.stream.colliders.length
    },platform)
    const watch=()=>page.evaluate(direction=>{
      const {game,draw,camera,events}=window.dreamlands
      const {sim}=game!
      for(let i=0;i<60;i++) game!.advance(1/60)
      let clock:import('../../../src/core/clock.ts').DreamClock
      const off=events.on('tick',e=>clock=e.clock)
      draw(0)
      off()
      camera.lookAt(0,0,-1)
      events.emit('tick',{seconds:1/60,clock:clock!})
      camera.lookAt(...direction)
      for(let i=0;i<420;i++) events.emit('tick',{seconds:1/60,clock:clock!})
      return sim.position.toArray()
    },pole)
    const frozen=()=>page.evaluate(()=>{
      const {game,state}=window.dreamlands
      const {sim,stream}=game!
      const town=stream.entries.find(e=>e.site.id==='olathoe')!.stream
      return [state.ice,town.colliders.length,town.root.getObjectByName('forum')!.visible,sim.world.contact.grounded]
    })
    assert.equal((await watch())[1],site.origin[1])
    assert.deepEqual(await frozen(),[true,1,false,true])
    await restore()
    assert.deepEqual(await frozen(),[true,1,false,true])
    assert.deepEqual(await watch(),platform)
    assert.deepEqual(await frozen(),[false,city,true,true])
    console.log('Olathoe tower, reload on ice, return to tower')
    if(part) return
  }
  if (!part || part==='landing') {
    await page.evaluate(async p=>{
      const {sim}=window.dreamlands.game!
      sim.frame='surface'
      sim.position.set(...p)
      const path='/tools/verify/routes/live.ts'
      await (await import(path)).prepare(['celephais','celephais-quays'])
    },docks.get('celephais')!.home.shore)
    await page.keyboard.press('f')
    await page.evaluate(()=>{for(let i=0;i<55;i++) window.dreamlands.game!.advance(1/60)})
    await page.keyboard.press('h')
    await page.keyboard.press('f')
    await page.keyboard.down('s')
    const motion=await page.evaluate(async ()=>{
      const {game,graph,eye}=window.dreamlands
      const {sim,advance,update}=game!
      advance(1/60)
      const path='/tools/verify/routes/capture.ts', live='/tools/verify/routes/live.ts'
      const {prepare}=await import(live)
      await (await import(path)).ready()
      const j=sim.journey!, last=eye.clone(), hero=eye.clone()
      let cut=0
      for (let i=0;sim.journey && i<14000;i++) {
        if (!advance(1/60)) { await prepare(); continue }
        if(j.distance<j.route.length-1) continue
        update(eye,graph.uniforms)
        const {x,y,z}=graph.uniforms.uDreamer.value
        hero.set(x,y,z).add(eye)
        cut=Math.max(cut,hero.distanceTo(sim.position))
        last.copy(hero)
      }
      return {cut,stern:j.deck!.feet.z,landed:!sim.journey && last.distanceTo(sim.position)<.1}
    })
    await page.keyboard.up('s')
    assert.ok(motion.landed && motion.stern>14 && motion.cut<.15,JSON.stringify(motion))
    await restore()
    console.log('Stern arrival and settings reload',motion)
    if (part==='landing') return
  }
  if (!part || part==='fades') {
    await page.evaluate(async p=>{
      const {game,state}=window.dreamlands
      state.settings.travel.free=false
      game!.sim.frame='surface'
      game!.sim.position.set(...p)
      // The frame loop must not spend the sinking while the shore streams in. The page reloads afterwards.
      window.requestAnimationFrame=()=>0
      const path='/tools/verify/routes/live.ts'
      await (await import(path)).prepare()
      // The rescue takes hold within the second and is caught in the middle of its fade.
      for(let i=0;i<60 && !(game!.sim.authority==='waiting' && game!.sim.fade>=.6);i++) game!.advance(1/60)
      if(game!.sim.authority!=='waiting' || game!.sim.fade<.6) throw Error('no shore rescue')
    },docks.get('inganok')!.point(-70,0,-1.2))
    await restore()
    await page.evaluate(()=>{
      const {game,draw}=window.dreamlands
      for(let i=0;i<16 && game!.sim.fade<1;i++) game!.advance(1/60)
      draw(0)
    })
    console.log('Rescued at the restored shore')
    await page.keyboard.press('Escape')
    assert.ok(await page.evaluate(()=>{
      const white=document.querySelector<HTMLElement>('#morning')!
      white.style.pointerEvents='auto'
      const button=document.activeElement!
      const {x,y,width,height}=button.getBoundingClientRect()
      const front=document.elementFromPoint(x+width/2,y+height/2)
      white.style.pointerEvents=''
      return white.style.opacity==='1' && button.matches('[data-action=resume]') && button===front
    }),'white fade obscures paused menu')
    await page.keyboard.press('Escape')
    console.log('Restored shore countdown, paused fade below menu')
    if (part) return
  }
  await page.evaluate(async p=>{
    const {game,state}=window.dreamlands
    const {sim}=game!
    for(let i=0;i<40;i++) game!.advance(1/60)
    for(let i=1;i<=22;i++) state.scenes.add(i)
    // One step from the open door of the room at home.
    sim.frame='sunset'
    sim.position.set(...p.at)
    sim.yaw=sim.facing=p.yaw
    const path='/tools/verify/routes/live.ts'
    await (await import(path)).prepare()
  },{at:localToFrame(home,[leaving[0],.02,3]),yaw:home.yaw+Math.PI})
  await page.keyboard.down('w')
  await page.evaluate(()=>{
    const game=window.dreamlands.game!
    for(let i=0;i<900 && !game.sim.morning;i++) game.advance(1/60)
    for(let i=0;i<45;i++) game.advance(1/60)
    if (!game.sim.morning || game.sim.frame!=='sunset') throw Error('sunset failed')
  })
  await page.keyboard.up('w')
  await restore()
  const ending=await page.evaluate(async ()=>{
    const {game}=window.dreamlands
    game!.advance(1/60)
    const {sim}=game!, fade=sim.fade
    const path='/tools/verify/routes/live.ts'
    const {prepare}=await import(path)
    for(let i=0;i<140;i++) if(!game!.advance(1/60)) await prepare()
    return {fade,frame:sim.frame,mode:sim.mode}
  })
  assert.ok(Math.abs(ending.fade-47/120)<1e-6 && ending.frame==='threshold' && ending.mode==='walk',JSON.stringify(ending))
  console.log('Restored sunset countdown and wake')
})
