import assert from 'node:assert/strict'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { newGame } from '../../../src/core/save.ts'
import { site } from '../../../src/regions/dylath-leen/site.ts'
import { enterPlay } from '../browser.ts'
import { nodeCheck } from '../node.ts'
import { walk } from './walk.ts'

const part=process.argv[2]
if(part!=='frames') walk()

// The whole world is drawn, not the site alone: the limits hold for what the traveller sees.
if(part!=='walk') await nodeCheck('Frames of Dylath-Leen',{ modules:[] },async (page,base)=>{
  const start=localToFrame(site,site.anchors.gate.position)
  const { version,...rest }=newGame('surface',{ position:start,forward:[0,0,1],up:[0,1,0] })
  await page.addInitScript(state=>localStorage.setItem('dreamlands',state),
    JSON.stringify({ version,...rest },(_,v)=>v instanceof Set ? [...v] : v))
  await page.goto(base+'?w=640&h=360')
  await page.waitForFunction(()=>window.__READY__,null,{ timeout:120000 })
  await enterPlay(page)
  for(const [name,{ position }] of Object.entries(site.anchors)) {
    const worst=await page.evaluate(async p=>{
      const { game,draw,graph }=window.dreamlands
      const { sim,stream }=game!
      window.requestAnimationFrame=()=>0
      let most={ triangles:0,calls:0,mb:0 }
      for(let k=0;k<4;k++) {
        sim.position.set(p[0],p[1]+.05,p[2])
        sim.velocity.set(0,0,0)
        sim.yaw=k*Math.PI/2
        for(let i=0;i<120;i++) {
          draw(1/60)
          graph.gpu.queue.drain()
          await new Promise(done=>setTimeout(done,0))
          if(i>8 && stream.entries.every(e=>!e.stream.pending)) break
        }
        const { triangles,calls,memory }=draw(0)
        most={ triangles:Math.max(most.triangles,triangles),calls:Math.max(most.calls,calls),
          mb:Math.max(most.mb,(memory.geometry+memory.textures+memory.targets)/1e6) }
      }
      return { ...most,drop:p[1]-sim.position.y,mode:sim.mode }
    },localToFrame(site,position))
    console.log('Frame',name,worst.triangles,'triangles',worst.calls,'calls',worst.mb.toFixed(0),'MB')
    assert.ok(worst.triangles<=3_000_000 && worst.calls<=800 && worst.mb<=1400,name)
    assert.ok(worst.mode==='walk' && Math.abs(worst.drop)<.5,name+' does not carry the traveller '+worst.drop)
  }
})
