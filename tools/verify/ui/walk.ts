import assert from 'node:assert/strict'
import { enterPlay } from '../browser.ts'
import { nodeCheck } from '../node.ts'
import { flight } from '../../../src/routes/threshold/way.ts'

await nodeCheck('A first walk',{ modules:['/src/audio/motion.ts'] },async(page,url)=>{
  const key=(code:string)=>page.keyboard.press(code)
  const choose=(action:string)=>page.click('[data-action='+action+']')
  const ready=()=>page.waitForFunction(()=>window.__READY__&&document.querySelector('#dream')?.getAttribute('data-page')==='title')
  await page.goto(url+'?w=320&h=180')
  await ready()
  const part=process.argv[2]
  if (part) assert.ok(['cavern','controls','quit'].includes(part),'unknown walk check '+part)
  if (part!=='quit') await enterPlay(page)
  if (!part || part==='cavern') {
    await page.waitForFunction(()=>window.dreamlands.ui!.audio.ctx.state==='running')
    assert.ok(await page.evaluate(()=>{
      const {state,game}=window.dreamlands
      return state.visited.has('deeper-slumber')&&document.querySelector('#arrival')!.textContent!.includes('沉眠')&&
        !game!.sim.world.routes.some(r=>r.from.site==='zakarion')
    }))
    const levels=await page.evaluate(async()=>{
      const path='/src/audio/motion.ts'
      const {movement,cues}:typeof import('../../../src/audio/motion.ts')=await import(path)
      return Promise.all(['fountains','evening'].map(async cue=>{
        const ctx=new OfflineAudioContext(1,48000,48000)
        const sound=cues[cue]
        const response=await fetch('/audio/ambience/'+sound+'.opus')
        const buffer=await ctx.decodeAudioData(await response.arrayBuffer())
        const output=ctx.createGain()
        output.connect(ctx.destination)
        movement(ctx,output,new Map([[sound,buffer]]),{}).trigger(cue)
        const samples=(await ctx.startRendering()).getChannelData(0)
        return samples.reduce((sum,x)=>sum+x*x,0)
      }))
    })
    assert.ok(levels.every(energy=>energy>0),'silent fountains or evening')
    console.log('Fountains and evening energy',levels)
    await key('m')
    await page.waitForSelector('#chart[data-ready] [data-place=deeper-slumber]')
    await key('m')
    const start=await page.evaluate(()=>window.dreamlands.game!.sim.position.z)
    await page.keyboard.down('w')
    await page.waitForFunction(z=>Math.abs(window.dreamlands.game!.sim.position.z-z)>1,start)
    // A new dream wakes facing on towards the Wood. The Cavern is behind, up the winding stair.
    const way=Array.from({length:Math.floor(flight.length/3)},(_,i)=>flight.along(flight.length-3*(i+1)).p.toArray())
    const steps=await page.evaluate(way=>{
      const {game,ui}=window.dreamlands
      const sim=game!.sim
      const [x,y,z]=sim.world.find('cavern-flame')
      const t=ui!.audio.library.passages.find(p=>p.id==='cavern-phantasms')!.trigger
      if(t.on!=='enter') throw Error('Missing cavern trigger')
      let next=0
      for(let i=0;i<8400&&sim.position.z>z+5;i++) {
        while(next<way.length&&Math.hypot(way[next][0]-sim.position.x,way[next][2]-sim.position.z)<2.5) next++
        const [u,,w]=way[next]??[x,y,z]
        sim.yaw=Math.atan2(sim.position.x-u,sim.position.z-w)
        game!.advance(1/60)
      }
      const p=sim.position
      return {stride:sim.stride,p:p.toArray(),radius:t.radius,distance:Math.hypot(p.x-x,p.y-y,p.z-z)}
    },way)
    await page.keyboard.up('w')
    assert.ok(steps.stride>0&&start-steps.p[2]>250&&steps.distance<steps.radius)
    console.log('Title, Gate, first steps, Cavern',steps)
    await page.waitForFunction(()=>window.dreamlands.ui!.audio.narration.current?.id==='cavern-phantasms')
    await page.waitForFunction(()=>window.dreamlands.state.heard.has('cavern-phantasms'),null,{timeout:55000})
    console.log('English recording completed')
  }
  if (!part || part==='controls') {
    if (part) await page.evaluate(()=>{
      const {state}=window.dreamlands
      state.visited.add('cavern-flame')
      state.heard.add('cavern-phantasms')
    })
    await key('Escape')
    await choose('settings')
    await choose('quality')
    assert.equal(await page.evaluate(()=>window.dreamlands.graph.buffers.colour.samples),0)
    await choose('invert')
    await choose('speed')
    await key('Escape')
    await choose('chart')
    await page.click('[data-place=cavern-flame] span')
    await page.click('[data-play=cavern-phantasms]')
    await page.waitForFunction(()=>window.dreamlands.ui!.audio.narration.current&&document.querySelector('#chart')&&!document.querySelector<HTMLElement>('#line')!.hidden)
    await key('m')
    await key('Escape')
    await choose('settings')
    const paused=await page.evaluate(()=>window.dreamlands.ui!.audio.narration.elapsed(performance.now()/1000))
    await choose('language')
    assert.ok(await page.evaluate(paused=>{
      const {narration}=window.dreamlands.ui!.audio
      const p=narration.current!
      const i=p.cues.findLastIndex(t=>t<=paused)
      return narration.elapsed(performance.now()/1000)===paused&&document.querySelector('#line')!.textContent===p.lines[i].en
    },paused))
    await choose('free')
    await key('Escape')
    await choose('resume')
    await page.waitForFunction(p=>window.dreamlands.ui!.audio.narration.elapsed(performance.now()/1000)>p+.1,paused)
    assert.ok(await page.evaluate(()=>{
      const {game,ui}=window.dreamlands
      const {sim}=game!
      const buttons=Array.from({length:16},()=>({pressed:false,value:0}))
      Object.defineProperty(navigator,'getGamepads',{value:()=>[{mapping:'standard',buttons,axes:[0,0,0,0]}],configurable:true})
      const input=ui!.input
      function press(i:number) {
        buttons[i].pressed=true
        input.poll()
        buttons[i].pressed=false
        input.poll()
      }
      press(9)
      press(1)
      const b=ui!.playing&&!input.read(sim).wake
      press(9)
      press(0)
      const a=ui!.playing&&!input.read(sim).act
      Reflect.deleteProperty(navigator,'getGamepads')
      const canvas=document.querySelector('canvas')!
      canvas.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,buttons:1,movementX:10,movementY:5}))
      const delta=input.read(sim)
      return a&&b&&Math.abs(delta.pitch-.01575)<1e-6&&Math.abs(delta.yaw+.0315)<1e-6&&sim.mode==='free'
    }))
    await key('Escape')
    await choose('wake')
    await page.waitForFunction(()=>{
      const sim=window.dreamlands.game!.sim
      return sim.mode==='free'&&sim.frame==='threshold'&&sim.position.z===sim.world.find('deeper-slumber')[2]
    })
    await page.addInitScript(()=>{
      let calls=0
      Object.defineProperty(navigator,'getGamepads',{value(){
        if(++calls>1) throw Error('Repeated gamepad request after denial')
        throw new DOMException('Gamepad access denied','SecurityError')
      }})
    })
    await page.reload()
    await ready()
    assert.ok(await page.evaluate(()=>{
      const {state,game,graph}=window.dreamlands
      window.dreamlands.ui!.input.poll()
      window.dreamlands.ui!.input.poll()
      return state.settings.language==='en'&&state.settings.controls!.invert&&graph.buffers.colour.samples===0&&
        state.visited.has('cavern-flame')&&state.heard.has('cavern-phantasms')&&game!.sim.position.z===game!.sim.world.find('deeper-slumber')[2]
    }))
    console.log('Replay, pause, live language, quality, mouse, gamepad, free flight, wake and reload passed')
  }
  if (part && part!=='quit') return
  const report=await page.evaluate(()=>{
    const {game,viewpoint}=window.dreamlands
    const {sim,player}=game!
    const route=sim.world.routes.find(r=>r.id==='celephais-serannian')!
    const metres=route.segments[0].length*.55
    sim.restore({...sim.snapshot(),journey:{id:route.id,metres,reverse:false,speed:20,active:true,heading:0}})
    const progress=player!(viewpoint()).route!.fraction
    sim.journey!.release()
    sim.journey=undefined
    const start=sim.position.clone()
    sim.frame='surface'
    const night=[0,-13000].map(z=>{
      sim.position.set(0,100,z)
      return player!(viewpoint()).nightfall
    })
    sim.frame='threshold'
    sim.position.copy(start)
    return {progress,expected:metres/route.length,night}
  })
  assert.equal(report.progress,report.expected)
  assert.ok(report.progress<.55)
  assert.deepEqual(report.night,[0,1])
  console.log('Journey progress at 55% of the first leg and nightfall',report)
  await key('Enter')
  await key('Escape')
  await page.evaluate(()=>{ Reflect.set(window,'stayed',true) })
  await choose('quit')
  // A browser has no window to close: it loads the title again.
  await page.waitForFunction(()=>!Reflect.get(window,'stayed'))
  await ready()
  console.log('Quit returned to title')
})
