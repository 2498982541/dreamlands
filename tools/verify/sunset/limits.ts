import assert from 'node:assert/strict'
import { site as valley } from '../../../src/regions/bronze-gate/site.ts'
import { site as home } from '../../../src/regions/old-boston/site.ts'
import { site as city } from '../../../src/regions/sunset-city/site.ts'
import { browserCheck } from '../browser.ts'

// Hard limits of a picture: what the brief never allows.
export const limits=()=>browserCheck(async (page,base,slot)=>{
  const wrong:string[]=[]
  for(const site of [city,home,valley]) for(const [k,{name}] of site.views.entries()) {
    await slot.next()
    await page.goto(base+'?shot='+site.id+'&view='+k+'&w=640&h=360')
    await page.waitForFunction(()=>window.__READY__,undefined,{timeout:150000})
    const m=await page.evaluate(()=>{ const {draw,graph}=window.dreamlands,{triangles,calls,memory}=draw(0); return {triangles,calls,mb:(memory.geometry+memory.textures+memory.targets)/1e6,error:graph.renderer.getContext().getError()} })
    console.log(site.id,name,m.triangles,'triangles',m.calls,'calls',m.mb.toFixed(0),'MB')
    if(m.triangles>3e6||m.calls>800||m.mb>1400||m.error) wrong.push(site.id+'/'+name)
  }
  assert.deepEqual(wrong,[])
})
