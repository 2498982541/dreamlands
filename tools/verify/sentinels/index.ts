import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { stableId } from '../../../src/core/random.ts'
import { site as desert } from '../../../src/regions/rock-desert/site.ts'
import { site as north } from '../../../src/regions/sentinels/site.ts'
import { watch, walk } from '../../../src/regions/sentinels/range.ts'
import { verifyLocation } from '../places/landmarks.ts'
import { browserCheck } from '../browser.ts'
import { simulate } from './simulation.ts'
import { live } from './live.ts'

const parts=process.argv.slice(2)
const selected=(id:string)=>!parts.length || parts.includes(id)
simulate()
const directory='build/shots/sentinels'
mkdirSync(directory,{recursive:true})
const measures:object[]=[]
const failures:string[]=[]
await browserCheck(async (page,base, slot)=>{
  for(const site of [north,desert]) for(const [i,view] of site.views.entries()) {
    if(!selected(view.name)) continue
    await slot.next()
    await page.goto(base+'?shot='+site.id+'&view='+i+'&w=960&h=540')
    await page.waitForFunction(()=>window.__READY__,undefined,{timeout:600_000})
    const target=view.reveal?.target ?? (site===desert ? 'split-stone' : view.name==='cairn' ? 'cairn' : watch)
    const report=await page.evaluate(async ([id,walking])=>{
      const {draw,graph,stream,scene}=window.dreamlands
      const {buffers,renderer}=graph
      const gl=renderer.getContext() as WebGL2RenderingContext
      const frame=draw(0)
      const {width,height}=buffers.visibility
      const data=new Uint32Array(width*height*4)
      renderer.setRenderTarget(buffers.visibility)
      gl.readBuffer(gl.COLOR_ATTACHMENT0)
      gl.readPixels(0,0,width,height,gl.RGBA_INTEGER,gl.UNSIGNED_INT,data)
      renderer.setRenderTarget(null)
      let target=0,walk=0,covered=0
      for(let i=0;i<data.length;i+=4) {
        if(data[i]===id) target++
        if(data[i]===walking) walk++
        if(data[i]) covered++
      }
      const diagnostics='/tools/verify/shots/diagnostics.ts'
      const {coverage,overdraw}=await import(diagnostics)
      const anchors=coverage(), layers=overdraw()
      const peak=graph.gpu.queue.peak
      stream.dispose()
      graph.dispose()
      renderer.dispose()
      const leaks=Object.values(graph.gpu.queue.memory).reduce((a,b)=>a+b,0)+scene.children.length
      return {anchors,triangles:frame.triangles,calls:frame.calls,peak,upload:frame.uploaded,
        covered,share:target/(width*height),walk,layers,leaks,error:gl.getError()}
    },[stableId(site.id+'/'+target),stableId(site.id+'/'+walk)])
    console.log(view.name,report)
    for(const a of report.anchors) {
      assert.ok(a.error<.002 && a.frame===site.frame)
      verifyLocation(site.id,a.frame,a.position)
    }
    if(site===desert || view.name==='cairn') assert.ok(report.anchors[0].share>0)
    measures.push({name:view.name,...report})
    const check=(ok:boolean,item:string)=>{ if (!ok) failures.push(view.name+' '+item) }
    // A stand-in for the frame time: the cairn view draws 763k in 9.3 ms at 1440p, inside the client's 13 ms.
    check(report.triangles<=(site===north ? 800000 : 3000000),'triangles')
    check(report.calls<=800 && report.peak<=1.4e9 && report.upload<=2e6,'GPU budget')
    check(report.layers.opaque<=2.5 && report.layers.transparent<=1.5,'overdraw')
    check(!report.leaks && !report.error && report.covered>0,'draw or release')
    check(view.name==='sentinels-range' ? !report.share : report.share>=(view.reveal?.minShare??.00001),'target coverage')
    check(!!report.walk===(view.name==='sentinels-walking'),'daytime walk')
  }
  if(selected('live')) await live(page,base)
})
writeFileSync(directory+'/'+(parts.join('-') || 'views')+'.json',JSON.stringify(measures,null,2))
assert.deepEqual(failures,[])
