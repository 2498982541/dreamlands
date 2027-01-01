import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { unitLimit, uploadLimit, type AssetManifest } from '../../../src/core/assets.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { newGame } from '../../../src/core/save.ts'
import { site as town } from '../../../src/regions/ilek-vad/site.ts'
import { site as sea } from '../../../src/regions/gnorri/site.ts'
import { turns } from '../../../src/regions/gnorri/plan.ts'
import { browserCheck, enterPlay } from '../browser.ts'
import { verifyLocation } from '../places/landmarks.ts'
import { views, visit } from './views.ts'
import { walk } from './walk.ts'

for(const site of [town,sea]) {
  const dir='build/assets/sites/'+site.id+'/'
  const manifest:AssetManifest=JSON.parse(readFileSync(dir+'manifest.json','utf8'))
  const anchor=site.anchors[site.owns[site.id]]
  const landmark=manifest.meshes.find(m=>m.name===anchor.landmark)!
  assert.deepEqual(landmark.position,anchor.position)
  verifyLocation(site.id,site.frame,localToFrame(site,landmark.position))
  assert.ok(manifest.silhouette.chunks.reduce((a,c)=>a+c.triangles,0)<=1500)
  const files=new Set(['manifest.json'])
  const units=[...manifest.silhouette.chunks,...manifest.colliders,...manifest.textures]
  for(const m of manifest.meshes) {
    assert.ok(m.lods[0].reduce((n,c)=>n+c.triangles,0)<=150000,m.name)
    units.push(...Object.values(m.lods).flat(),...(m.cells??[]))
  }
  for(const u of units) {
    assert.ok(u.bytes<=unitLimit,u.name)
    files.add(u.path)
  }
  const bytes=[...files].reduce((sum,p)=>sum+statSync(dir+p).size,0)
  assert.ok(bytes<=60e6)
  console.log(site.id,bytes,'bytes')
}

walk()
const stops=views.filter(v=>['approach','pier','corridor','landward','throne','spur','watch','tomorrow','growth','folds'].includes(v.name))
await browserCheck(async(page,url,slot)=>{
  // From the observation window the distant quarry is resident at startup.
  // Jumping straight offshore from the quay would stream its entire district mid-check.
  const state=newGame('surface',{position:localToFrame(sea,sea.anchors.watch.position),forward:[0,0,-1],up:[0,1,0]})
  state.settings.narration.automatic=false
  await page.addInitScript(data=>localStorage.setItem('dreamlands',data),JSON.stringify(state,(_,v)=>v instanceof Set?[...v]:v))
  await page.goto(url+'?w=160&h=90')
  await page.waitForFunction(()=>window.__READY__,null,{timeout:900_000})
  await page.evaluate(()=>{window.requestAnimationFrame=()=>0})
  await slot.next()
  await enterPlay(page)
  console.log('In play above the labyrinth')
  for(const view of stops) {
    await slot.next()
    const result=await page.evaluate(visit,view)
    const {name,calls,triangles,upload,bytes,mode,gl,drop,fronts}=result
    const message=JSON.stringify(result)
    assert.ok(!gl && upload<=uploadLimit && bytes<=1.4e9 && calls<=800 && triangles<=2_500_000,message)
    assert.ok(mode===view.mode && Math.abs(drop)<.5,message)
    if(mode==='aboard') assert.ok(result.eye[1]>0,message)
    if(name==='watch') assert.deepEqual(fronts,[1,0])
    if(name==='tomorrow') assert.deepEqual(fronts,[2,0])
    if(name==='folds') assert.deepEqual(fronts,[233-turns.length,turns.length])
    console.log(name,calls,triangles,upload,bytes,fronts)
  }
})
