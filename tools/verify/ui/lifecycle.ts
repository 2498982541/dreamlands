import assert from 'node:assert/strict'
import type { Page } from 'playwright-core'

export async function lifecycle(page:Page,url:string) {
  await page.goto(url+'ui.html?audio')
  await page.evaluate(()=>localStorage.clear())
  await page.goto(url+'ui.html')
  await page.waitForFunction(()=>!!window.stage)
  await page.keyboard.press('Enter')
  const fade=await page.evaluate(()=>{
    const {ui,player}=window.stage
    const morning=document.querySelector<HTMLElement>('#morning')!
    function visible() {
      ui.frame(player,1)
      return morning.checkVisibility({opacityProperty:true})
    }
    const escape=()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}))
    const playing=visible()
    escape()
    const paused=visible()
    morning.style.pointerEvents='auto'
    const button=document.activeElement!
    const {x,y,width,height}=button.getBoundingClientRect()
    const above=button.matches('[data-action=resume]') && document.elementFromPoint(x+width/2,y+height/2)===button
    morning.style.pointerEvents=''
    escape()
    return [playing,paused,above,visible()]
  })
  assert.deepEqual(fade,[true,true,true,true])
  const times=await page.evaluate(async()=>{
    const {travel}=window.stage
    travel(1); travel(2); travel(3)
    const original=HTMLCanvasElement.prototype.toDataURL
    HTMLCanvasElement.prototype.toDataURL=()=>{throw Error('Synchronous chart encoding')}
    const times=[]
    const m=()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyM'}))
    for(let i=0;i<3;i++) {
      const begin=performance.now()
      m()
      while(!document.querySelector('#chart[data-ready]')) await new Promise(requestAnimationFrame)
      times.push(performance.now()-begin)
      if(i===0) while(!document.querySelector('#chart[data-inked]')) await new Promise(requestAnimationFrame)
      m()
    }
    HTMLCanvasElement.prototype.toDataURL=original
    return times
  })
  console.log('First chart, then cached opens (ms)',times)
  assert.ok(times[0]<600&&times.slice(1).every(t=>t<150))
  const bytes=await page.evaluate(async()=>{
    const {discovery}=await import('/src/ui/discovery.ts' as string)
    const {mapToFrame}=await import('/src/core/coordinates.ts' as string)
    const book=discovery()
    for(const zone of ['ground','clouds','seabed']) for(let i=0;i<=96;i++) for(let j=0;j<=69;j++)
      book.track('surface',zone,mapToFrame('surface',i/96,j/69))
    return JSON.stringify(book.book).length
  })
  assert.ok(bytes<130000)
  await page.evaluate(async()=>{
    const {ui,state,player,visit}=window.stage
    const {site}=await import('/src/regions/_fixture/site.ts' as string)
    await ui.audio.ctx.suspend()
    state.settings.narration.voice=false
    ui.audio.apply()
    visit('ulthar')
    player.sites=[{...site,id:'ulthar',owns:{ulthar:'centre'},origin:player.position,
      anchors:{...site.anchors,'cobbled-street':site.anchors.centre}}]
  })
  await page.waitForFunction(()=>window.stage.ui.audio.narration.current?.id==='ulthar-streets'&&!document.querySelector<HTMLElement>('#line')!.hidden)
  assert.equal(await page.evaluate(()=>window.stage.ui.audio.ctx.state),'suspended')
  await page.keyboard.press('w')
  await page.waitForFunction(()=>window.stage.ui.audio.ctx.state==='running')
  await page.evaluate(()=>{
    const {state,ui}=window.stage
    state.settings.narration.voice=true
    ui.audio.apply()
    state.heard.add('celephais-arrival')
    state.heard.add('sentinels-revealed')
    // The chart pins only places reached.
    state.visited.add('sentinels')
  })
  await page.waitForFunction(()=>Math.abs(window.stage.ui.audio.mix.ambience.gain.value-.35481)<.001)
  await page.keyboard.press('m')
  assert.equal(await page.locator('[data-place=sentinels]').count(),1)
  await page.click('[data-place=sentinels] span')
  assert.equal(await page.locator('[data-play=sentinels-revealed]').count(),1)
  await page.keyboard.press('Escape')
  await page.route('**/narration/celephais-arrival.opus',r=>r.fulfill({body:'broken'}),{times:1})
  const warning=page.waitForEvent('console',msg=>msg.type()==='warning'&&msg.text().includes('celephais-arrival'))
  await page.evaluate(()=>{
    const {audio}=window.stage.ui
    audio.narration.replay('celephais-arrival')
  })
  await warning
  await page.evaluate(()=>window.stage.ui.audio.narration.replay('sentinels-revealed'))
  await page.waitForFunction(()=>window.stage.ui.audio.narration.current?.id==='sentinels-revealed')
  assert.ok(await page.evaluate(()=>!window.stage.state.heard.has('ulthar-streets')))
  await page.keyboard.press('m')
  const labels=await page.evaluate(async()=>{
    const {places,sheetOf}=await import('/src/ui/world.ts' as string)
    const {state}=window.stage
    for(const place of places.values()) if(sheetOf(place)==='surface') state.visited.add(place.id)
    const m=()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyM'}))
    const report=[]
    for(const lang of ['en','zh'] as const) {
      state.settings.language=lang
      m()
      // A name stands by its place. In the crowd the others wait for a closer look.
      const names=[...document.querySelectorAll('.pin span')].filter(n=>getComputedStyle(n).visibility==='visible')
      const boxes=names.map(n=>n.getBoundingClientRect())
      const far=names.filter((n,i)=>{
        const pin=n.parentElement!.getBoundingClientRect(),b=boxes[i]
        return Math.hypot((pin.left+pin.right-b.left-b.right)/2,(pin.top+pin.bottom-b.top-b.bottom)/2)>innerHeight*.16
      })
      const clear=boxes.every((a,i)=>boxes.slice(i+1).every(b=>
        Math.min(a.right,b.right)-Math.max(a.left,b.left)<1||Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)<1))
      report.push([document.querySelectorAll('.pin').length,names.length>30,far.length,clear])
      m()
    }
    return report
  })
  assert.deepEqual(labels,[[108,true,0,true],[108,true,0,true]])
  await page.goto(url+'ui.html?audio')
  const stopped=await page.evaluate(async()=>{
    const {newGame}=await import('/src/core/save.ts' as string)
    const {EventBus}=await import('/src/core/events.ts' as string)
    const {sound}=await import('/src/audio/index.ts' as string)
    const state=newGame('surface',{})
    state.settings.controls={master:100,speech:100,music:100,ambience:100}
    const audio=await sound(new EventBus(),state,()=>{})
    const fetch=window.fetch
    const pending:AbortSignal[]=[]
    window.fetch=(_,options)=>{
      pending.push(options!.signal!)
      return new Promise<Response>((_,reject)=>options!.signal!.addEventListener('abort',()=>reject(options!.signal!.reason)))
    }
    // A second unlock starts nothing. Music waits for the landscape, so a scene's clip is the other load.
    audio.unlock()
    audio.unlock()
    audio.scene('river')
    audio.dispose()
    await Promise.resolve()
    window.fetch=fetch
    return pending.map(signal=>signal.aborted)
  })
  assert.deepEqual(stopped,[true,true])
  console.log('Suspension, replay recovery, disposal, compact trail',bytes)
}
