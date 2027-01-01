import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { unitLimit, uploadLimit, type AssetManifest } from '../../../src/core/assets.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { newGame } from '../../../src/core/save.ts'
import { site as port } from '../../../src/regions/baharna/site.ts'
import { site as lake } from '../../../src/regions/yath/site.ts'
import { site as ruins } from '../../../src/regions/yath-ruins/site.ts'
import { enterPlay } from '../browser.ts'
import { nodeCheck } from '../node.ts'
import { start, step, terrain } from '../routes/slice.ts'
import { crowds, walk } from './walk.ts'

const sites=[port,lake,ruins]
for(const site of sites) {
  const path='build/assets/sites/'+site.id+'/'
  const manifest:AssetManifest=JSON.parse(readFileSync(path+'manifest.json','utf8'))
  const anchor=site.anchors[site.owns[site.id]]
  const pivot=manifest.meshes.find(m=>m.name===anchor.landmark)!
  assert.deepEqual(pivot.position,anchor.position)
  const [x,,z]=localToFrame(site,pivot.position)
  assert.equal(site.frame,'surface')
  assert.ok(Math.hypot(x-site.origin[0],z-site.origin[2])<site.radius,site.id+' pivot outside arrival volume')
  const units=[...manifest.silhouette.chunks,...manifest.colliders,...manifest.textures]
  assert.ok(manifest.silhouette.chunks.reduce((a,c)=>a+c.triangles,0)<=1500)
  let biggest=0
  for(const m of manifest.meshes) {
    biggest=Math.max(biggest,m.lods[0].reduce((a,c)=>a+c.triangles,0))
    units.push(...Object.values(m.lods).flat(),...(m.cells??[]))
  }
  assert.ok(biggest<=150000)
  const files=new Set(['manifest.json'])
  for(const unit of units) {
    assert.ok(unit.bytes<=unitLimit,unit.path)
    files.add(unit.path)
  }
  const bytes=[...files].reduce((sum,f)=>sum+statSync(path+f).size,0)
  assert.ok(bytes<=60e6,site.id)
  console.log(site.id,bytes,'bytes, largest mesh',biggest,'triangles')
}

crowds()
walk()

// Count the world at the actual entrances, including the other two sites across Yath.
const basin=localToFrame(lake,lake.anchors.basin.position)
const water=terrain.water('surface',basin[0],basin[2])!
assert.ok(water.depth>15 && Math.abs(water.level-water.depth-lake.anchors.basin.position[1])<.002)
const swimmer=start([basin[0],water.level+.1,basin[2]])
step(swimmer,{},220)
// Ngranek's foot now stands in the north-west of the lake, the nearest dry ground to the basin.
const {x:ashore,z:inland}=swimmer.position
assert.ok(swimmer.mode==='walk' && swimmer.position.y>water.level && terrain.sample('surface',ashore,inland).height>water.level &&
  Math.hypot(ashore-basin[0],inland-basin[2])>40)
swimmer.dispose()
const views=sites.flatMap(site=>Object.entries(site.anchors).flatMap(([name,{position}])=>{
  const mode:'walk'|'free'=name==='basin'?'free':'walk'
  const at=localToFrame(site,mode==='free'?[0,water.level+2,0]:position)
  return [0,Math.PI].map(a=>({name,at,mode,yaw:site.yaw+a}))
}))
await nodeCheck('Baharna and Yath',{ modules:[] },async (page,base)=>{
  const state=newGame('surface',{position:views[0].at,forward:[0,0,-1],up:[0,1,0]})
  state.hours=22
  await page.addInitScript(data=>localStorage.setItem('dreamlands',data),
    JSON.stringify(state,(_,v)=>v instanceof Set?[...v]:v))
  await page.goto(base+'?w=320&h=180')
  await page.waitForFunction(()=>window.__READY__,null,{timeout:120000})
  await page.evaluate(()=>{ window.requestAnimationFrame=()=>0 })
  await enterPlay(page)
  const count=(samples:typeof views)=>page.evaluate(async samples=>{
    const {game,draw,graph}=window.dreamlands
    const {sim,stream,chase}=game!
    const rows=[]
    for(const {name,at,mode,yaw} of samples) {
      sim.mode=mode
      sim.position.set(...at)
      sim.velocity.set(0,0,0)
      sim.yaw=sim.facing=yaw
      sim.pitch=.04
      game!.reset()
      for(let i=0;i<60;i++) chase.step(sim,true)
      let peak=0,frames=0
      do {
        if(++frames>90) throw Error(name+' still loading')
        peak=Math.max(peak,draw(0).uploaded)
        await new Promise(done=>setTimeout(done,0))
      } while(stream.entries.some(e=>e.stream.pending) || !game!.terrain.pages.supported('surface',at[0],at[2]))
      // The free camera observes open water. Only the dry landings take footsteps.
      if(mode==='walk') for(let i=0;i<30;i++) game!.advance(1/60)
      const {triangles,calls,memory,uploaded}=draw(0)
      rows.push({name,triangles,calls,bytes:memory.geometry+memory.textures+memory.targets,
        upload:Math.max(peak,uploaded),gl:graph.renderer.getContext().getError(),correct:mode===sim.mode,drop:at[1]-sim.position.y})
    }
    return rows
  },samples)
  const results=[]
  for(let i=0;i<views.length;i+=2) {
    const batch=await count(views.slice(i,i+2))
    for(const r of batch) {
      const error=JSON.stringify(r)
      assert.ok(r.correct && Math.abs(r.drop)<.5,error)
      assert.ok(r.triangles<=2_500_000 && r.calls<=800 && r.bytes<=1.4e9,error)
      assert.ok(r.upload<=uploadLimit && !r.gl,error)
    }
    results.push(...batch)
    console.log(batch.map(r=>r.name+' '+r.triangles+'/'+r.calls).join(', '))
  }
  console.log(results.length,'frames, maxima',Math.max(...results.map(r=>r.triangles)),'triangles,',
    Math.max(...results.map(r=>r.calls)),'calls,',Math.max(...results.map(r=>r.upload)),'bytes uploaded')
})
