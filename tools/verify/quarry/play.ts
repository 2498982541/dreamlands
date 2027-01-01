import assert from 'node:assert/strict'
import type { Page } from 'playwright-core'
import type { BufferGeometry, Mesh, ShaderMaterial, Vector4 } from 'three'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { site } from '../../../src/regions/onyx-path/site.ts'
import { light } from '../../../src/regions/sentinels/range.ts'
import { gate,point } from '../../../src/regions/onyx-path/track.ts'
import { enterPlay } from '../browser.ts'
import { manual } from '../routes/control.ts'

export async function play(page:Page,url:string) {
  await manual(page)
  await page.goto(url+'?w=200&h=112')
  const ready=async()=>{
    await page.waitForFunction(()=>window.__READY__,null,{polling:100,timeout:150000})
    await enterPlay(page)
  }
  await ready()
  const events:string[]=[]
  await page.exposeFunction('onEncounter',(name:string)=>events.push(name))
  const listen=()=>page.evaluate(()=>{
    window.dreamlands.events.on('event',({site,name})=>{
      if ((site==='onyx-path' || site==='giant-quarry') && !['enter','leave','return'].includes(name)) Reflect.get(window,'onEncounter')(name)
    })
  })
  const tick=(n:number)=>page.evaluate(n=>{
    const {game}=window.dreamlands
    for(let i=0;i<n;i++) game!.advance(1/60)
    return game!.sim.ride.phase
  },n)
  const place=(z:number)=>page.evaluate(async p=>{
    const {sim}=window.dreamlands.game!
    sim.frame='surface'
    sim.position.set(...p).y+=sim.vehicle?.seat ?? 0
    const path='/tools/verify/routes/live.ts'
    await (await import(path)).prepare(['onyx-path','giant-quarry'])
  },localToFrame(site,point(z,0,.13)))
  const state=()=>page.evaluate(()=>{
    const {sim}=window.dreamlands.game!
    return [sim.ride.snapshot(),sim.ride.animal.position.toArray(),sim.position.toArray(),sim.authority]
  })
  async function restore() {
    const before=await state()
    await page.reload()
    await ready()
    assert.deepEqual(await state(),before)
    await listen()
  }
  await listen()
  await place(gate)
  await tick(25)
  await page.keyboard.press('f')
  assert.equal(await tick(55),'ridden')
  await place(71)
  assert.equal(await tick(65),'balk')
  await page.keyboard.press('f')
  assert.equal(await tick(1),'balk')
  assert.equal(await tick(58),'led')
  await page.keyboard.down('w')
  await page.evaluate(()=>{
    const game=window.dreamlands.game!
    game.sim.yaw=0
    for(let i=0;i<2700 && game.sim.ride.phase!=='bolt';i++) game.advance(1/60)
  })
  await page.keyboard.up('w')
  assert.equal(await tick(25),'bolt')
  await restore()
  assert.equal(await tick(610),'gone')
  assert.deepEqual(events,['mounted','leading','balk','cry','bolt','gone'])
  console.log('Play across reload',events)
  await page.evaluate(async horizon=>{
    const {game,scene,draw}=window.dreamlands
    const {sim,advance}=game!
    sim.position.set(...sim.world.find('rock-desert')).y+=55
    sim.velocity.setScalar(0)
    const path='/tools/verify/routes/live.ts'
    await (await import(path)).prepare(['rock-desert'])
    const trail=scene.getObjectByName('footprints') as Mesh<BufferGeometry,ShaderMaterial>
    const prints:Vector4[]=trail.material.uniforms.tracks.value
    for(let i=0;i<45;i++) advance(1/60)
    draw(0)
    const sky=(id:string)=>game!.stream.entries.find(e=>e.site.id===id)!.site.light.horizon
    if(sky('rock-desert')!==horizon || sky('sentinels')===horizon) throw Error('Watcher light escaped its site')
    if(sim.velocity.y>=0 || prints.some(p=>p.w)) throw Error('Footprints during fall')
    for(let i=0;i<240;i++) advance(1/60)
  },light.horizon)
  await page.keyboard.down('w')
  assert.ok(await page.evaluate(()=>{
    const {game,scene,draw}=window.dreamlands
    for(let i=0;i<45;i++) game!.advance(1/60)
    draw(0)
    const trail=scene.getObjectByName('footprints') as Mesh<BufferGeometry,ShaderMaterial>
    const prints:Vector4[]=trail.material.uniforms.tracks.value
    return prints.some(p=>p.w) && prints.every(p=>p.toArray().every(Number.isFinite))
  }),'missing tracks on sand')
  await page.keyboard.up('w')
}
