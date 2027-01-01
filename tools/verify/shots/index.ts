import assert from 'node:assert/strict'
import { browserCheck, enterPlay } from '../browser.ts'
import { shots } from './run.ts'
import { cpuLimit, trace } from './cpu.ts'
import { instrument } from './transfers.ts'

const args=process.argv.slice(2)
const ids=args.filter(arg=>!arg.startsWith('--'))
const views=args.filter(arg=>arg.startsWith('--view=')).map(a=>a.slice(7))
const benchmark=args.includes('--timings')
const fixtures=benchmark ? ['_fixture','_fixture-city','_fixture-wood','effects','play'] : ['_fixture']
const selected=ids.length ? ids : fixtures
const sites=selected.filter(id=>id!=='effects' && id!=='play')
if(sites.length) await shots(sites,benchmark,views)
if(selected.includes('effects')) await browserCheck(async(page,url)=>{
  await page.addInitScript(instrument)
  await page.goto(url+'?shot=_fixture&w=256&h=144')
  await page.waitForFunction(()=>window.__READY__)
  const finish=await trace(page)
  const {delayed,total,error}=await page.evaluate(async()=>{
    const path='/tools/verify/shots/effects.ts'
    return (await import(path)).effects()
  })
  await finish([delayed])
  assert.ok(delayed.cpuMs>cpuLimit,'Shadow work escaped CPU budget')
  console.log('Visible forest after hidden uploads',total)
  assert.equal(error,0)
  assert.ok(total>=1996000 && total<=2000000)
})
if(selected.includes('play')) await browserCheck(async(page,url)=>{
  await page.addInitScript(()=>{
    const raf=requestAnimationFrame
    window.requestAnimationFrame=callback=>raf(time=>{
      if (!window.__READY__ || callback.name!=='loop') callback(time)
    })
  })
  await page.goto(url+'?w=320&h=180')
  await page.waitForFunction(()=>window.__READY__,null,{timeout:150000})
  await enterPlay(page)
  const r=await page.evaluate(async()=>{
    const path='/tools/verify/shots/play.ts'
    return (await import(path)).play()
  })
  console.log('Gate, high over port, wall, reverse, sky and cairn',r)
  assert.ok(r.calls<=800 && r.triangles<=2500000 && r.peak<=1.4e9)
  assert.ok(r.shares[0]>=.036 && r.shares[1]>=.036)
  assert.deepEqual(r.shares.slice(2),[0,0])
  assert.equal(r.linked,0)
  assert.equal(r.pending,0)
  assert.ok(Object.values(r.memory).every(n=>n===0))
})
