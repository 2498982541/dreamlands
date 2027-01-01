// The story as it runs on a graphics card, at 1600x900: into it from the title, every chapter by the key,
// one picture each after the leaf has lifted, the leaves, the page of chapters in both languages, a reload
// in the middle and the end. Pictures land in build/shots/story; look at all of them.
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { leaving, site as boston } from '../../../src/regions/old-boston/plan.ts'
import { chapters } from '../../../src/story/chapters.ts'
import { bundle, scratch } from '../../node/bundle.ts'
import { nodeOnline, onNode, type RemotePage } from '../../node/remote.ts'

// Names of chapters to stop at for a picture; all without any.
const only=process.argv.slice(2)
if(!await nodeOnline()) { console.error('render node offline'); process.exit(3) }
const out='build/shots/story'
mkdirSync(out,{recursive:true})
const files=await bundle(process.cwd(),'index.html',join(scratch,'story'))

const wait=(page:RemotePage,ms:number)=>page.evaluate((ms:number)=>new Promise<void>(done=>setTimeout(done,ms)),ms)
const clear=(page:RemotePage)=>page.waitForFunction(()=>window.__READY__===true && !document.querySelector('#card'),240_000)
const where=(page:RemotePage)=>page.evaluate(()=>{
  const {sim}=window.dreamlands.game!
  return {mode:sim.mode,frame:sim.frame,dark:sim.dark,p:sim.position.toArray().map(Math.round),route:sim.journey?.route.id,
    hint:document.querySelector('#hint')!.textContent,saved:JSON.parse(localStorage.getItem('dreamlands-story')!).chapter}
})
const click=(page:RemotePage,selector:string)=>page.evaluate((s:string)=>document.querySelector<HTMLButtonElement>(s)!.click(),selector)

await onNode('story',files,{width:1600,height:900,timeoutSeconds:3600},async page=>{
  await page.goto('index.html')
  await clear(page)
  await page.screenshot(join(out,'title-zh.png'))
  const ordinary=()=>page.evaluate(()=>localStorage.getItem('dreamlands'))
  await page.key('press','Enter')
  await wait(page,1500)
  await page.goto('index.html')
  await clear(page)
  const before=await ordinary()
  await click(page,'[data-action=story]')
  await page.screenshot(join(out,'chapters-new-zh.png'))
  await click(page,'[data-chapter=steps]')
  await wait(page,2500)
  await page.screenshot(join(out,'card-first-zh.png'))
  for(const [i,c] of chapters.entries()) {
    const started=Date.now()
    await clear(page)
    await wait(page,2500)
    const at=await where(page)
    console.log(i+1,c.id,((Date.now()-started)/1000).toFixed(0)+'s',JSON.stringify(at))
    assert.equal(at.saved,c.id)
    assert.ok(!at.dark,c.id+' opens dark')
    if(!only.length || only.includes(c.id)) await page.screenshot(join(out,String(i+1).padStart(2,'0')+'-'+c.id+'.png'))
    if(c.id==='ulthar') {
      // A reload in the middle of a chapter goes on where it was.
      await page.key('down','KeyW')
      await wait(page,1500)
      await page.key('up','KeyW')
      await wait(page,800)
      const walked=await where(page)
      await page.goto('index.html')
      await clear(page)
      await wait(page,1000)
      const back=await where(page)
      assert.ok(Math.hypot(back.p[0]-walked.p[0],back.p[2]-walked.p[2])<=1 && back.saved===c.id,'reload: '+JSON.stringify([walked,back]))
      // So does the chapter under way when it is taken up from the title.
      await page.key('press','Escape')
      await click(page,'[data-action=chapters]')
      await click(page,'[data-action=toTitle]')
      await wait(page,1000)
      await clear(page)
      await click(page,'[data-action=story]')
      await click(page,'[data-chapter='+c.id+']')
      await wait(page,1000)
      await clear(page)
      const resumed=await where(page)
      assert.ok(Math.hypot(resumed.p[0]-walked.p[0],resumed.p[2]-walked.p[2])<=1,'from the title: '+JSON.stringify([walked,resumed]))
      console.log('resumes after a reload and from the title:',c.id)
    }
    await page.key('press','KeyN')
    if(i===1 || i===chapters.length-1) {
      await wait(page,2000)
      await page.screenshot(join(out,(i===1 ? 'card-zh' : 'card-end')+'.png'))
    }
  }
  await page.waitForFunction(()=>window.__READY__===true && !document.querySelector('#card') && document.querySelector('#dream')!.getAttribute('data-page')==='title',120_000)
  await page.screenshot(join(out,'title-after.png'))
  assert.equal(await ordinary(),before,'the story wrote into the ordinary dream')

  // English, with all chapters finished: the page of chapters, a leaf and a replay.
  await page.evaluate(()=>{
    const state=JSON.parse(localStorage.getItem('dreamlands')??'null') ?? JSON.parse(localStorage.getItem('dreamlands-story')!)
    state.settings.language='en'
    delete state.chapter
    localStorage.setItem('dreamlands',JSON.stringify(state))
  })
  await page.goto('index.html')
  await clear(page)
  await page.screenshot(join(out,'title-en.png'))
  await click(page,'[data-action=story]')
  await page.screenshot(join(out,'chapters-all-en.png'))
  await click(page,'[data-chapter=dylath]')
  await wait(page,2500)
  await page.screenshot(join(out,'card-en.png'))
  await clear(page)
  await wait(page,2500)
  await page.screenshot(join(out,'dylath-en.png'))
  await page.key('press','Escape')
  await page.screenshot(join(out,'menu-en.png'))
  await click(page,'[data-action=controls]')
  await page.screenshot(join(out,'controls-story-en.png'))
  await page.key('press','Escape')
  await click(page,'[data-action=chapters]')
  await page.screenshot(join(out,'chapters-story-en.png'))
  await click(page,'[data-action=toTitle]')
  await wait(page,1000)
  await clear(page)
  await page.screenshot(join(out,'title-back-en.png'))
  await click(page,'[data-action=story]')
  // A chapter that ends by itself: out to the black ship and aboard. At a walk: a key let go over the wire
  // comes late enough for a runner to leave the end of the pier.
  await click(page,'[data-chapter=dylath]')
  await clear(page)
  await wait(page,1000)
  await page.key('down','KeyW')
  await page.waitForFunction(()=>window.dreamlands.game!.sim.interaction()?.kind==='board',90_000)
  await page.key('up','KeyW')
  await page.key('press','KeyF')
  await page.waitForFunction(()=>!!document.querySelector('#card'),30_000)
  await clear(page)
  await wait(page,2000)
  assert.equal((await where(page)).saved,'edge','boarding does not lead on')
  // Standing still in the round hall, the herald still comes although the void has been seen.
  await page.key('press','Escape')
  await click(page,'[data-action=chapters]')
  await click(page,'[data-chapter=kadath]')
  await clear(page)
  await page.key('down','KeyW')
  await page.waitForFunction(()=>window.dreamlands.game!.sim.position.z<-11019,120_000)
  await page.key('up','KeyW')
  await page.waitForFunction(()=>window.dreamlands.ui!.audio.narration.current?.id==='kadath-herald',120_000)
  await wait(page,2000)
  await page.screenshot(join(out,'herald.png'))

  // Every other ending of its own, in the running game, with the game's time hurried along. That each
  // can be reached on foot is the simulation's part; here the traveller is put at the start of the way.
  const open=async(id:string)=>{
    await page.key('press','Escape')
    await click(page,'[data-action=chapters]')
    await click(page,'[data-chapter='+id+']')
    await clear(page)
    await wait(page,500)
  }
  const setOut=(route:string,mount?:string)=>page.evaluate(([route,mount]:string[])=>{
    const {sim}=window.dreamlands.game!, r=sim.world.routes.find(r=>r.id===route)!
    sim.relocate(r.from.frame,r.segments[0].entry.position,0,0)
    if(mount) {
      sim.vehicle=sim.vehicles.find(v=>v.id===mount)!
      sim.mode=sim.vehicle.mode
    }
    sim.depart()
    if(sim.journey?.route.id!==route) throw new Error('no way '+route)
  },[route,mount??''])
  const hurry=(until:'card'|'alight')=>page.evaluate(async(until:string)=>{
    const {game}=window.dreamlands
    for(let i=0;!(until==='card' ? document.querySelector('#card') : !game!.sim.journey);i++) {
      if(i>3000) throw new Error('no end: '+game!.sim.position.toArray().map(Math.round))
      for(let k=0;k<30;k++) game!.advance(1/60)
      await new Promise(requestAnimationFrame)
    }
  },until)
  const onward=async(id:string)=>{
    await hurry('card')
    if(id==='sunset') {
      await page.waitForFunction(()=>window.__READY__===true && !document.querySelector('#card') && document.querySelector('#dream')!.getAttribute('data-page')==='title',120_000)
    } else {
      await clear(page)
      await wait(page,1000)
      const next=chapters[chapters.findIndex(c=>c.id===id)+1].id
      assert.equal((await where(page)).saved,next,id+' does not lead on')
    }
    console.log('ends by itself:',id)
  }
  await open('edge')
  await onward('edge')
  await open('moon')
  await setOut('cats')
  await onward('moon')
  await open('ngranek')
  await page.key('press','KeyF')
  await wait(page,1500)
  await onward('ngranek')
  await open('pnath')
  await setOut('ladder')
  await page.key('down','KeyW')
  await onward('pnath')
  await page.key('up','KeyW')
  await open('gugs')
  await page.key('down','KeyW')
  await onward('gugs')
  await page.key('up','KeyW')
  await open('kadath')
  await setOut('kadath','kadath/flying')
  await onward('kadath')
  await open('void')
  await hurry('alight')
  await page.key('press','KeyF')
  await wait(page,1500)
  await onward('void')
  await open('sunset')
  await page.evaluate((door:Vec3)=>{
    const {sim}=window.dreamlands.game!
    sim.relocate('sunset',door,0,0)
  },localToFrame(boston,[leaving[0],leaving[1],leaving[2]]))
  await onward('sunset')
  const errors=page.messages.filter(m=>['error','pageerror'].includes(m.type))
  assert.deepEqual(errors,[])
})
console.log('Pictures in',out)
