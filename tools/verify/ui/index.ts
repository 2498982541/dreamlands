import './contracts.ts'
import { guide } from './guide.ts'
import { lifecycle } from './lifecycle.ts'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { browserCheck } from '../browser.ts'
import { nodeCheck } from '../node.ts'
import type {} from './stage.ts'

const folder='build/shots/ui/'
mkdirSync(folder,{recursive:true})
if(process.argv[2]!=='guide') await nodeCheck('The interface',{ pages:['index.html','ui.html'], concepts:true, timeoutSeconds:3600, modules:[
  '/src/ui/sight.ts','/src/ui/discovery.ts','/src/ui/world.ts','/src/core/coordinates.ts','/src/core/save.ts','/src/core/events.ts',
  '/src/audio/index.ts','/src/regions/_fixture/site.ts','/tools/verify/ui/arrivals.ts',
] },async(page,url)=>{
  if(process.argv[2]==='lifecycle') return lifecycle(page,url)
  const key=(s:string)=>page.keyboard.press(s)
  const click=(action:string)=>page.locator('[data-action='+action+']').click()
  const ui=async()=>page.waitForFunction(()=>!!window.stage)
  const reload=async()=>{
    await page.reload()
    await ui()
  }
  const shot=async(name:string)=>{
    await page.evaluate(()=>document.fonts.ready)
    await page.screenshot({path:folder+name+'.png'})
    console.log(name)
  }
  async function backdrop(path:string) {
    await page.evaluate(async path=>{
      const image=new Image()
      image.src='/concept/'+encodeURIComponent(path)
      await image.decode()
      document.body.style.backgroundImage='url('+image.src+')'
    },path)
  }
  const sizes=[[1280,720],[1920,1080],[2560,1440],[3440,1440]]
  let checks=0
  async function bounds(allLines=false) {
    for(const [width,height] of sizes) {
      await page.setViewportSize({width,height})
      const result=await page.evaluate(async all=>{
        await new Promise(requestAnimationFrame)
        const root=document.querySelector('#dream')!
        const clones:HTMLElement[]=[]
        if(all) for(const p of window.stage.ui.audio.library.passages) for(const line of p.lines) {
          const el=document.createElement('div')
          el.id='line'
          el.textContent=line[window.stage.state.settings.language]
          root.append(el)
          clones.push(el)
        }
        await document.fonts.ready
        const errors:string[]=[]
        let count=0
        const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
        for(let node=walker.nextNode();node;node=walker.nextNode()) {
          const parent=node.parentElement!
          if(!node.textContent!.trim()||!parent.checkVisibility({opacityProperty:true,visibilityProperty:true})) continue
          const range=document.createRange()
          range.selectNodeContents(node)
          const box=parent.getBoundingClientRect()
          for(const rect of range.getClientRects()){
            count++
            if(rect.left<-.5||rect.top<-.5||rect.right>innerWidth+.5||rect.bottom>innerHeight+.5||
              rect.left<box.left-1||rect.right>box.right+1||rect.top<box.top-1||rect.bottom>box.bottom+1)
              errors.push(parent.id+' '+node.textContent!.slice(0,28)+' '+JSON.stringify({rect,box}))
          }
        }
        clones.forEach(c=>c.remove())
        return {errors,count}
      },allLines)
      assert.deepEqual(result.errors.slice(0,4),[],width+' overflow '+result.errors.length+' '+result.errors.slice(0,2))
      checks+=result.count
    }
    await page.setViewportSize({width:1280,height:720})
  }
  await page.goto(url+'?shot=_fixture&w=320&h=180')
  await page.waitForFunction(()=>window.__READY__)
  const coverage=await page.evaluate(async()=>{
    const {sight}=await import('/src/ui/sight.ts' as string)
    const {graph,draw,camera,eye}=window.dreamlands
    const sample=sight()
    graph.passes.push(sample.pass)
    const read=()=>sample.visibleShare('_fixture','moon')
    read()
    draw(0)
    for(let i=0;i<100&&!read();i++) await new Promise(resolve=>setTimeout(resolve,50))
    const centre=read()
    eye.x+=100
    draw(0)
    const moved=read()
    eye.x-=100
    camera.rotateY(Math.PI)
    draw(0)
    return [centre,read(),moved]
  })
  console.log('Visible share before and after turning',coverage)
  assert.ok(coverage[0]>.01&&coverage[1]===0&&coverage[2]===0)
  await page.goto(url+'ui.html')
  await ui()
  console.log(await page.evaluate(async ()=>{
    const {arrivals}=await import('/tools/verify/ui/arrivals.ts' as string)
    return arrivals(window.stage.ui.audio.library.passages)
  }))
  assert.deepEqual(await page.evaluate(()=>{
    const {land,ridges,rivers,rim}=window.stage.map
    return [land.length,ridges.length,rivers.length,rim![20]]
  }),[31,34,12,[1175/2000,30.0542/1438]])
  assert.equal(await page.evaluate(()=>window.stage.state.heard.size),0)
  await key('Enter')
  await key('Escape')
  await click('settings')
  await page.mouse.click(950,40)
  await key('ArrowRight')
  assert.equal(await page.evaluate(()=>document.activeElement?.getAttribute('data-action')),'language')
  await key('ArrowLeft')
  for(const option of ['voice','text','automatic','free','invert','quality','hints']) await click(option)
  for(const option of ['master','music','speech','ambience','speed']) {
    await page.focus('[data-action='+option+']')
    await key('ArrowLeft')
  }
  const saved=await page.evaluate(()=>window.stage.state.settings)
  assert.deepEqual(saved.narration,{voice:false,text:false,automatic:false})
  assert.deepEqual(saved.controls,{master:80,speech:95,music:70,ambience:75,speed:95,invert:true})
  assert.ok(saved.quality==='low'&&saved.travel.free&&saved.hints===false)
  await reload()
  assert.deepEqual(await page.evaluate(()=>window.stage.state.settings),saved)
  await page.click('#menu button')
  for(const [when,hour] of [['dusk',18],['fullMoon',336],['dawn',342]] as const) {
    await key('Escape')
    await click(when)
    assert.equal(await page.evaluate(()=>window.stage.clock.hours),hour)
  }
  await page.evaluate(()=>{
    const {state,ui}=window.stage
    Object.assign(state.settings.narration,{voice:true,text:true,automatic:true})
    ui.audio.apply()
  })
  const controls=await page.evaluate(()=>{
    const {tick}=window.stage
    const buttons=Array.from({length:16},()=>({pressed:false}))
    const device={mapping:'',buttons:buttons.slice(0,10),axes:[0,0,0,0]}
    Object.defineProperty(navigator,'getGamepads',{value:()=>[device],configurable:true})
    tick()
    device.mapping='standard'
    tick()
    device.buttons=buttons
    const press=(i:number)=>{
      buttons[i].pressed=true
      tick()
      buttons[i].pressed=false
      tick()
    }
    press(8)
    const chart=!!document.querySelector('#chart')
    press(8)
    press(9)
    press(13)
    const active=document.activeElement!.getAttribute('data-action')
    press(1)
    Reflect.deleteProperty(navigator,'getGamepads')
    return [chart,active,tick()]
  })
  assert.deepEqual(controls,[true,'chart',true])
  const timing=await page.evaluate(()=>{
    const {tick}=window.stage
    const start=performance.now()
    for(let i=0;i<3000;i++) tick()
    return (performance.now()-start)/3000
  })
  console.log('UI ms/frame',timing)
  assert.ok(timing<.5)
  for(const language of ['zh','en'] as const) {
    if(process.argv[2]&&process.argv[2]!==language) continue
    await page.evaluate(language=>{
      const {state}=window.stage
      state.settings.language=language
      // Free flight unlocks the whole chart; the stages below are of a traveller on foot.
      state.settings.travel.free=false
      state.visited.clear()
      state.heard.clear()
      state.cooldown=0
      // Left on by the settings above, free flight would open the whole chart.
      state.settings.travel.free=false
    },language)
    await page.goto(url+'ui.html?audio')
    await page.evaluate(()=>localStorage.removeItem('dreamlands-chart'))
    await page.goto(url+'ui.html')
    await ui()
    await backdrop('art-realms/K1-sentinels')
    await shot('title-'+language)
    await bounds()
    await key('Enter')
    await key('Escape')
    await shot('menu-'+language)
    await bounds()
    await click('controls')
    await shot('controls-'+language)
    await bounds()
    await key('Escape')
    await click('settings')
    await shot('settings-'+language)
    await bounds(true)
    await key('Escape')
    await key('Escape')
    for(let stage=1;stage<=4;stage++) {
      await page.evaluate(stage=>window.stage.travel(stage),stage)
      await key('m')
      await page.waitForSelector('#chart[data-inked]')
      assert.equal(await page.locator('.pin span:visible').count(),await page.locator('.pin').count())
      await page.evaluate(()=>document.fonts.ready)
      const name=stage===4?'underworld':'chart-'+stage
      await shot(name+'-'+language)
      if(stage===3) {
        if(language==='zh') await shot('chart')
        await key('=')
        await page.waitForSelector('#chart[data-ready]')
        await shot('zoom-'+language)
        await key('-')
        await page.waitForSelector('#chart[data-ready]')
      }
      await bounds()
      if(stage===1) {
        assert.equal(await page.locator('[data-place]').count(),1)
        assert.equal(await page.locator('[data-sheet]').count(),0)
      }
      await key('m')
    }
    await page.evaluate(()=>{
      const {move,visit}=window.stage
      visit('kadath')
      visit('kadath-pass')
      for(let i=0;i<=25;i++) move(.46+i*.009,.04+.07*Math.abs(i-12)/12)
      move(.585,-.05)
    })
    await key('m')
    await page.waitForSelector('#chart[data-inked]')
    await page.locator('[data-place=kadath]').focus()
    for(let i=0;i<5;i++) await key('=')
    await page.evaluate(()=>(document.activeElement as HTMLElement).blur())
    await page.waitForSelector('#chart[data-ready]')
    await shot('north-'+language)
    await key('m')
    await reload()
    await key('Enter')
    await page.evaluate(()=>{
      const {state,move}=window.stage
      move(.53,.58)
      state.visited.add('bronze-gate')
      for(const p of ['celephais-arrival','celephais-gate','celephais-aran','sea-meets-sky','bronze-gate-valley'])state.heard.add(p)
    })
    await key('m')
    assert.equal(await page.locator('[data-sheet=underworld]').count(),1)
    assert.equal(await page.locator('[data-place=bronze-gate]').count(),0)
    await page.click('[data-echo]')
    assert.equal(await page.locator('[data-play=bronze-gate-valley]').count(),1)
    await key('Escape')
    await page.click('[data-place=celephais] span')
    assert.equal(await page.locator('[data-play]').count(),4)
    await bounds()
    await backdrop('art-realms/S2-celephais-impasto')
    await page.click('[data-play=celephais-arrival]')
    const cue=()=>page.waitForFunction(()=>window.stage.ui.audio.narration.current&&!document.querySelector<HTMLElement>('#line')!.hidden)
    await cue()
    await page.evaluate(()=>window.stage.ui.audio.ctx.suspend())
    await shot('margin-'+language)
    await key('m')
    await cue()
    await page.waitForFunction(()=>document.querySelector('#line')!.getAnimations().length===0)
    await page.evaluate(()=>window.stage.ui.audio.ctx.suspend())
    await shot('subtitle-bright-'+language)
    const start=await page.evaluate(()=>window.stage.ui.audio.narration.started)
    await key('Escape')
    await click('settings')
    await click('language')
    await shot('paused-'+language)
    assert.ok(await page.evaluate(start=>{
      const {ui,state}=window.stage
      const {narration}=ui.audio
      const time=narration.elapsed(performance.now()/1000)
      const index=narration.current!.cues.findLastIndex(t=>t<=time)
      const line=document.querySelector('#line')!
      const x=document.querySelector('[data-action=language]')!.getBoundingClientRect().right
      return start===narration.started&&line.getBoundingClientRect().left>x&&getComputedStyle(line).opacity==='1'&&
        line.textContent===narration.current!.lines[index][state.settings.language]
    },start))
    await click('language')
    await click('voice')
    await page.waitForFunction(()=>window.stage.ui.audio.mix.speech.gain.value<.01)
    assert.ok(await page.evaluate(()=>window.stage.ui.audio.mix.speech.gain.value<.01))
    await click('voice')
    await click('text')
    await page.waitForFunction(()=>document.querySelector<HTMLElement>('#line')!.hidden)
    await click('text')
    await reload()
    await backdrop('art-realms/K1-sentinels')
    await key('Enter')
    await page.evaluate(async()=>{
      const {visit,player}=window.stage
      player.bright=0
      visit('sentinels')
      window.stage.state.visited.delete('sentinels')
      const {site}=await import('/src/regions/_fixture/site.ts' as string)
      player.sites=[{...site,id:'sentinels',origin:player.position,owns:{sentinels:'centre'},
        views:[{...site.views[0],name:'sentinel-reveal'}]}]
      player.camera.visibleShare=()=>.12
    })
    await cue()
    await page.waitForFunction(()=>Math.abs(window.stage.ui.audio.mix.ambience.gain.value-.35481)<.001&&document.querySelector('#line')!.getAnimations().length===0)
    await page.evaluate(()=>window.stage.ui.audio.ctx.suspend())
    await shot('subtitle-dark-'+language)
    assert.ok(await page.evaluate(()=>{
      const {ui,player,tick}=window.stage
      const {mix,narration}=ui.audio
      player.position=[10,0,1]
      player.camera.forward=[1,0,0]
      return tick()&&narration.current?.id==='sentinels-revealed'&&Math.abs(mix.ambience.gain.value-.35481)<.001
    }))
    await bounds(true)
  }
  console.log(checks,'text rectangles inside viewport and parent, 4 resolutions',process.argv[2]??'zh and en')
  if(!process.argv[2]) await lifecycle(page,url)
})
// The node's page is sandboxed and may not lock the pointer: what guides the traveller stays here.
if(!process.argv[2]||process.argv[2]==='guide') await browserCheck(guide)
