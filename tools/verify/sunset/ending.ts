import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { newGame } from '../../../src/core/save.ts'
import { origin } from '../../../src/regions/bronze-gate/plan.ts'
import { bundle } from '../../node/bundle.ts'
import { nodeOnline, onNode } from '../../node/remote.ts'

// Through the little gate into the white, back to the title, and on from before the wall.
// It plays on the render node: a software renderer needs minutes for the second start.
export async function ending() {
  if(!await nodeOnline()) process.exit(3)
  const files=await bundle(process.cwd(),'index.html',join(tmpdir(),'sunset-ending'))
  const save=newGame('surface',{position:[origin[0],origin[1]+.1,origin[2]-9],forward:[0,0,1],up:[0,1,0]})
  save.settings.hints=false
  const html=files.find(f=>f.path==='index.html')!.source
  const stored=JSON.stringify(JSON.stringify(save,(_,v)=>v instanceof Set ? [...v] : v))
  writeFileSync(html,readFileSync(html,'utf8').replace('<head>',`<head><script>if(!sessionStorage.begun){sessionStorage.begun=1;localStorage.setItem('dreamlands',${stored})}</script>`))
  await onNode('The bronze gate',files,{width:640,height:360,timeoutSeconds:900},async page=>{
    const ready=()=>page.waitForFunction('window.__READY__ === true',200000)
    const pause=(ms:number)=>page.evaluate(`new Promise(r=>setTimeout(r,${ms}))`)
    await page.goto('index.html')
    await ready()
    await page.key('press','Enter')
    await pause(4000)
    await page.evaluate('window.before=true')
    await page.key('down','w')
    // The page leaves in the middle of one of these calls.
    let white=0,gone=false
    for(let i=0;i<60&&!gone;i++) {
      const seen=await page.evaluate<{before:boolean;fade:number}>('new Promise(r=>setTimeout(()=>r({before:!!window.before,fade:window.dreamlands?.game?.sim.fade??0}),300))').catch(()=>undefined)
      if(seen?.before) white=Math.max(white,seen.fade)
      gone=!!seen&&!seen.before
    }
    await page.key('up','w')
    assert.ok(gone&&white===1,`no end behind the gate, white ${white}`)
    await ready()
    const after=await page.evaluate(()=>({playing:window.dreamlands.ui!.playing,at:window.dreamlands.game!.sim.position.toArray()}))
    assert.ok(!after.playing,'the title is not open')
    assert.ok(Math.hypot(after.at[0]-origin[0],after.at[2]-origin[2]+15)<1,'woke at '+after.at)
    console.log('Gate, white, title, and on again before the wall',after.at)
  })
}
