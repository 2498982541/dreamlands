import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import type { SiteDef } from '../../../src/core/site.ts'
import { browserCheck } from '../browser.ts'

export async function verifyViews(sites:SiteDef[]) {
  const errors:string[]=[], results:unknown[]=[]
  await browserCheck(async (page,base,slot)=>{
    for(const site of sites) for(const [k,{name,reveal}] of site.views.entries()) {
      await slot.next()
      await page.goto(base+'?shot='+site.id+'&view='+k+'&w=800&h=450')
      await page.waitForFunction(()=>window.__READY__,undefined,{timeout:120000})
      const m=await page.evaluate(async id=>{
        const {draw,graph}=window.dreamlands
        const {triangles,calls,memory,uploaded}=draw(0)
        const util='/tools/verify/shots/diagnostics.ts'
        const {coverage}=await import(util)
        const {renderer,buffers:{visibility}}=graph, {width,height}=visibility
        const pixels=new Uint32Array(width*height)
        renderer.readRenderTargetPixels(visibility,0,0,width,height,pixels,undefined,0)
        let share=0
        for(const pixel of pixels) share+=Number(pixel===id)
        return {triangles,calls,mb:(memory.geometry+memory.textures+memory.targets)/1e6,uploaded,share:share/width/height,
          anchor:coverage()[0].error,error:renderer.getContext().getError()}
      },reveal ? (await import('../../../src/core/random.ts')).stableId(site.id+'/'+reveal.target) : 0)
      console.log(site.id,name,m.triangles,'triangles',m.calls,'calls',m.mb.toFixed(0),'MB',m.share.toFixed(4))
      results.push({site:site.id,name,...m})
      if(m.triangles>1.5e6 || m.calls>500 || m.mb>1400 || m.error || m.anchor>.002 || reveal && m.share<reveal.minShare) errors.push(name)
    }
  })
  mkdirSync('build/shots/kadath',{recursive:true})
  writeFileSync('build/shots/kadath/views.json',JSON.stringify(results,null,2))
  assert.deepEqual(errors,[])
}
