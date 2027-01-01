import assert from 'node:assert/strict'
import type { Page } from 'playwright-core'
import { enterPlay } from '../browser.ts'
import { manual } from '../routes/control.ts'

export async function guide(page:Page,url:string) {
  await page.goto(url+'ui.html?audio')
  await page.evaluate(()=>localStorage.clear())
  await manual(page)
  await page.goto(url+'?w=240&h=135')
  // A software renderer takes minutes to open the grown world on three busy cores.
  await page.waitForFunction(()=>window.__READY__,null,{timeout:600_000})
  const key=(code:string)=>page.keyboard.press(code)
  const expect=(name:string,locked=false)=>page.waitForFunction(([name,locked])=>
    document.querySelector<HTMLElement>('#dream')!.dataset.page===name &&
    (document.pointerLockElement===document.querySelector('body > canvas'))===locked,[name,locked],{polling:50})
  await expect('title')
  await enterPlay(page)
  await expect('play',true)
  assert.ok(await page.evaluate(()=>{
    const {ui,game}=window.dreamlands
    ui!.input.read(game!.sim)
    document.pointerLockElement!.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,movementX:20}))
    return Math.abs(ui!.input.read(game!.sim).yaw+.06)<1e-6
  }))
  await key('m')
  await expect('chart')
  await key('m')
  await expect('play',true)
  await page.evaluate(()=>document.exitPointerLock())
  await expect('menu')
  await page.click('[data-action=resume]')
  await expect('play',true)
  await key('Escape')
  await expect('menu')
  await key('Enter')
  await expect('play',true)
  await page.evaluate(()=>window.dispatchEvent(new Event('blur')))
  await expect('menu')
  await key('Enter')
  await expect('play',true)
  await page.evaluate(()=>{
    for(const code of ['Escape','Enter','Escape','Enter'])
      window.dispatchEvent(new KeyboardEvent('keydown',{code}))
  })
  await expect('play',true)
  console.log('Pointer lock, mouse look, chart, escape, external unlock and blur passed')
  console.log(await page.evaluate(async()=>{
    const {run}=await import('/tools/verify/ui/play.ts' as string)
    return run()
  }))
}
