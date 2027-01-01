import assert from 'node:assert/strict'
import type { Page } from 'playwright-core'
import { newGame } from '../../../src/core/save.ts'
import type { Recording } from '../../../src/travel/benchmark.ts'
import { origin, waste } from '../../../src/regions/sentinels/range.ts'

export async function live(page:Page,base:string) {
  const {settings}=newGame('surface',{position:waste,forward:[0,0,-1],up:[0,1,0]})
  const start:Recording={
    version:1,seed:'night ride',settings,samples:[],
    start:{frame:'surface',position:waste,hours:23,
      travel:{mode:'walk',yaw:0,pitch:0,facing:0,vehicle:-1,harbour:''}},
  }
  await page.addInitScript(path=>{window.__BENCHMARK__=path},start)
  await page.goto(base+'?w=480&h=270')
  await page.waitForFunction(()=>window.__READY__,null,{timeout:600_000})
  // The script jumps a kilometre from the desert to the cairn in one tick.
  // The three mounts, not the birds of the road of Leng, which are there sooner.
  await page.waitForFunction(()=>{
    let mounts=0
    window.dreamlands.scene.traverse(o=>{ if(o.name==='shantak' && o.parent!.parent!.name!=='road-heights') mounts++ })
    return mounts===3
  },null,{timeout:600_000})
  const result=await page.evaluate(async pin=>{
    const module='/src/travel/simulation.ts', clock='/src/core/clock.ts'
    const {Controls,dt}=await import(module)
    const {DreamClock}=await import(clock)
    const {game,draw,scene,events,graph}=window.dreamlands
    const {sim,chase}=game!
    const tick={clock:new DreamClock(23),seconds:dt}
    const c=new Controls(), signals:string[]=[]
    let beats=0
    events.on('event',e=>{if (e.site==='sentinels') signals.push(e.name)})
    events.on('sound',e=>{if(e.name==='clopping') beats++})
    function run(n:number) {
      for(let i=0;i<n;i++) {
        sim.step(c)
        chase.step(sim,false)
        events.emit('tick',tick)
      }
    }
    const watcher=scene.getObjectByName('watcher-0')!
    const watchers=watcher.parent!.children.filter(w=>w.children.length===4 &&
      w.children.every(level=>level.children.length && level.children.every(mesh=>(mesh as import('three').Mesh).geometry.index!.count)))
    if(watchers.length!==11) throw Error('Incomplete watcher levels '+watchers.length)
    let trianglesNear=0
    watcher.children[0].traverse(o=>{
      const mesh=o as import('three').Mesh
      if(mesh.isMesh) trianglesNear+=mesh.geometry.index!.count/3
    })
    const sand=game!.stream.entries.find(e=>e.site.id==='rock-desert')!.site
    const horizon=sand.light.horizon
    const tracks=(scene.getObjectByName('footprints') as import('three').Mesh<import('three').BufferGeometry,import('three').RawShaderMaterial>).material.uniforms
    sim.position.y+=9
    run(30)
    const airborne=sim.velocity.y<0 && tracks.tracks.value.every((p:import('three').Vector4)=>p.w===0)
    run(72)
    c.forward=1
    run(130)
    c.forward=0
    run(20)
    const moving=beats
    run(240)
    sim.position.set(pin[0]-3,pin[1],pin[2])
    // Move the eye too, or the frame loop keeps reloading the old desert pages.
    chase.step(sim,false)
    draw(0)
    await game!.terrain.pages.move('surface',sim.position.x,sim.position.z)
    const landing=sim.world.contact.ground('surface',sim.position).height
    if(Math.abs(landing-pin[1])>.0625) throw Error('Missing cairn page '+landing)
    sim.position.y=landing
    c.act=true
    run(60)
    c.rise=1
    run(430)
    const {triangles,calls}=draw(0)
    // The road of Leng has birds of the same name. Only one is to be seen here, under the traveller.
    function ridden() {
      const seen:import('three').Object3D[]=[]
      scene.traverseVisible(o=>{ if(o.name==='shantak') seen.push(o) })
      const [bird]=seen
      return seen.length===1 && bird.children.filter(level=>level.visible).length===1 &&
        bird.parent!.position.clone().add(window.dreamlands.eye).distanceTo(sim.position)<8
    }
    const mounted=()=>sim.vehicle?.kind==='shantak' && sim.vehicle.home==='sentinels'
    const riding=mounted() && ridden()
    const footprints=[...tracks.tracks.value,...tracks.heading.value].flatMap(v=>v.toArray())
    const result={airborne,finite:footprints.every(Number.isFinite),trianglesNear,independent:sand.light.horizon===horizon,moving,beats,signals,triangles,calls,riding,mode:sim.mode,altitude:sim.position.y-pin[1]}
    c.rise=-1
    run(900)
    c.rise=0
    c.act=true
    run(90)
    draw(0)
    const off={mode:sim.mode,vehicle:sim.vehicle?.id ?? '',height:sim.position.y-pin[1],waits:ridden()}
    c.act=true
    run(90)
    draw(0)
    const again={mode:sim.mode,riding:mounted() && ridden()}
    await game!.dispose()
    graph.dispose()
    graph.renderer.dispose()
    return {...result,off,again,memory:graph.gpu.queue.memory}
  },origin)
  console.log('Live approach and takeoff',result)
  assert.ok(result.airborne && result.finite && result.independent)
  assert.equal(result.trianglesNear,38498)
  assert.ok(result.moving>0 && result.beats===result.moving)
  assert.deepEqual(result.signals.slice(0,3),['wing-rush','phosphorescence','flight'])
  assert.ok(result.riding && result.mode==='flying' && result.altitude>100)
  assert.ok(result.off.mode==='walk' && !result.off.vehicle && Math.abs(result.off.height)<1 && result.off.waits,'got off at the cairn')
  assert.ok(result.again.mode==='flying' && result.again.riding,'mounted again')
  assert.ok(result.triangles<=3000000 && result.calls<=800)
  assert.ok(Object.values(result.memory).every(n=>!n))
}
