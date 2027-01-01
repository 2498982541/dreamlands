import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import type { Page } from 'playwright-core'
import { browserCheck } from '../browser.ts'
import type {} from './stage.ts'

const folder='build/shots/q2-chart'
mkdirSync(folder,{recursive:true})
const ready=(page:Page)=>page.waitForFunction(()=>!!window.stage,null,{timeout:120000,polling:100})
const click=(page:Page,action:string)=>page.locator('[data-action='+action+']').click()
const shown=(page:Page,name:string)=>page.waitForSelector('#dream[data-page='+name+']',{state:'attached',timeout:120000})

// Where every mark and name stands, and how far the engraved ground under a mark is from it.
const sample=(page:Page)=>page.evaluate(async()=>{
  const {x,y}=await import('/src/ui/engrave.ts' as string)
  const {places}=await import('/src/ui/world.ts' as string)
  await new Promise(requestAnimationFrame)
  const map=document.querySelector<HTMLCanvasElement>('.atlas canvas')!
  const [a,b,scale]=map.dataset.tile!.split(',').map(Number)
  const box=map.getBoundingClientRect()
  let offset=0
  const names:Record<string,string>={}
  for(const pin of document.querySelectorAll<HTMLElement>('.pin')) {
    const l=places.get(pin.dataset.place!)!,mark=pin.getBoundingClientRect(),name=pin.querySelector('span')!.getBoundingClientRect()
    if(l.u!==null) offset=Math.max(offset,Math.hypot(
      box.left+(x(l.u)*scale-a)*box.width/map.width-mark.left-mark.width/2,
      box.top+(y(l.v)*scale-b)*box.height/map.height-mark.top-mark.height/2))
    // A name under the pointer is unfolded to its full form.
    if(pin.matches(':hover')) continue
    names[l.id]=[name.left-mark.left,name.top-mark.top].map(Math.round).join()+pin.querySelector('span')!.className
  }
  return {offset,names,tile:map.dataset.tile!,ground:document.querySelector<HTMLElement>('.ground')!.style.transform}
})

// Drag with the mouse and zoom with the wheel, as the player does, sampling every step.
async function drag(page:Page) {
  const from=await page.evaluate(()=>{
    const r=document.querySelector('.atlas')!.getBoundingClientRect()
    for(let i=0;i<200;i++) {
      const x=r.x+r.width*(.5+.3*Math.sin(i)),y=r.y+r.height*(.5+.3*Math.cos(i*1.7))
      if(!document.elementFromPoint(x,y)!.closest('.pin')) return {x,y,w:r.width,h:r.height}
    }
    throw Error('no open sea to take hold of')
  })
  let worst=0,moved=0,steps=0
  const tiles=new Set<string>()
  for(const zoom of [0,-1,-1,1,1,1]) {
    if(zoom) {
      await page.mouse.move(from.x,from.y)
      await page.mouse.wheel(0,zoom*100)
    }
    await page.mouse.move(from.x,from.y)
    await page.mouse.down()
    const start=await sample(page)
    for(let i=1;i<=8;i++) {
      await page.mouse.move(from.x+from.w*.02*i*(zoom<0?1:-1),from.y+from.h*.015*i)
      const now=await sample(page)
      worst=Math.max(worst,now.offset)
      tiles.add(now.tile)
      for(const [id,at] of Object.entries(now.names)) if(id in start.names)
        assert.equal(at,start.names[id],id+' moved against its mark while the chart was dragged')
      if(now.ground!==start.ground) moved++
      steps++
    }
    await page.mouse.up()
  }
  assert.ok(worst<.5 && moved>steps/2 && tiles.size>2,JSON.stringify({worst,moved,tiles:tiles.size}))
  return {steps,worstOffsetPx:+worst.toFixed(3),groundMoved:moved,tiles:tiles.size}
}

await browserCheck(async(page,url)=>{
  await page.goto(url+'ui.html')
  await ready(page)
  await page.keyboard.press('Enter')
  await page.evaluate(()=>{
    const {state,travel}=window.stage
    travel(1)
    state.heard.add('celephais-arrival')
    window.dispatchEvent(new Event('pagehide'))
    const legacy=JSON.parse(localStorage.getItem('dreamlands')!)
    delete legacy.savedAt
    localStorage.setItem('dreamlands',JSON.stringify(legacy))
  })
  await page.reload()
  await ready(page)
  await click(page,'saves')
  assert.equal(await page.locator('.slots > div').count(),8)
  assert.match(await page.locator('[data-slot="0"]').innerText(),/塞勒菲斯/)
  for(const language of ['zh','en'] as const) {
    await page.evaluate(lang=>{
      const saved=JSON.parse(localStorage.getItem('dreamlands')!)
      saved.settings.language=lang
      localStorage.setItem('dreamlands',JSON.stringify(saved))
    },language)
    await page.reload()
    await ready(page)
    for(const [width,height] of [[1280,720],[2560,1440]]) {
      await page.setViewportSize({width,height})
      const shot=async(name:string)=>{
        await page.evaluate(()=>document.fonts.ready)
        const outside=await page.locator('#menu button:visible, #menu header:visible, .slots:visible').evaluateAll(items=>
          items.some(item=>{const r=item.getBoundingClientRect();return r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight}))
        assert.equal(outside,false,name+' outside viewport')
        await page.screenshot({path:folder+'/'+name+'-'+language+'-'+width+'.png'})
      }
      await shot('title')
      await click(page,'saves')
      await shot('saves')
      await page.locator('[data-slot="0"] [data-action=delete]').click()
      await shot('confirm')
      await click(page,'cancel')
      await click(page,'back')
      await page.keyboard.press('Enter')
      await page.evaluate(()=>window.stage.visit('ulthar'))
      await page.keyboard.press('Escape')
      await shot('menu')
      await click(page,'settings')
      await shot('settings')
      await click(page,'back')
      await click(page,'resume')
      await page.keyboard.press('m')
      await page.waitForSelector('#chart[data-inked]')
      await page.locator('[data-place=celephais]').focus()
      await page.keyboard.press('Enter')
      const cue=page.locator('[data-play=celephais-arrival]')
      assert.match(await cue.getAttribute('aria-label')??'',/重听|Listen/)
      assert.doesNotMatch(await cue.innerText(),/重听|Listen/)
      await shot('replay')
      await page.keyboard.press('Escape')
      await page.keyboard.press('m')
      await page.keyboard.press('g')
      await page.keyboard.press('m')
      await page.waitForSelector('#chart[data-inked]')
      assert.ok(await page.locator('.pin').count()>100)
      await shot('free-chart')
      for(const sheet of ['moon','underworld','clouds','surface']) {
        await page.locator('[data-sheet='+sheet+']').click()
        await page.waitForSelector('#chart[data-inked]')
        if(sheet==='clouds') assert.equal(await page.locator('[data-place=serannian]').count(),1)
      }
      console.log(language,width,await drag(page))
      await page.keyboard.press('m')
      await page.keyboard.press('g')
      await page.keyboard.press('m')
      assert.equal(await page.locator('.pin').count(),2)
      await page.keyboard.press('m')
      await page.reload()
      await ready(page)
    }
  }
  await click(page,'saves')
  await page.locator('[data-slot="1"] [data-action=start]').click()
  await ready(page)
  await shown(page,'play')
  assert.equal(await page.evaluate(()=>window.stage.state.visited.size),0)
  await page.evaluate(()=>window.stage.visit('nir'))
  await page.keyboard.press('Escape')
  await click(page,'settings')
  await click(page,'saves')
  await page.locator('[data-slot="0"] [data-action=load]').click()
  await ready(page)
  await shown(page,'play')
  assert.deepEqual(await page.evaluate(()=>[...window.stage.state.visited]),['celephais','ulthar'])
  await page.keyboard.press('Escape')
  await click(page,'settings')
  await click(page,'saves')
  await page.locator('[data-slot="1"] [data-action=delete]').click()
  await click(page,'confirm')
  assert.equal(await page.evaluate(()=>localStorage.getItem('dreamlands-2')),null)
  assert.equal(await page.evaluate(()=>localStorage.getItem('dreamlands-chart-2')),null)
})
