import assert from 'node:assert/strict'
import { stableId } from '../../../src/core/random.ts'
import { site as city } from '../../../src/regions/moon-city/site.ts'
import { site as fungi } from '../../../src/regions/moon-fungi/site.ts'
import { browserCheck } from '../browser.ts'
import { verifyLocation } from '../places/landmarks.ts'

await browserCheck(async (page,url,slot)=>{
  for(const site of [city,fungi]) {
    const anchor=site.anchors[site.owns[site.id]]
    let best=0
    for(const [i,view] of site.views.entries()) {
      await slot.next()
      await page.goto(url+'?shot='+site.id+'&view='+i+'&w=640&h=360')
      await page.waitForFunction(()=>window.__READY__,undefined,{timeout:90000})
      const id=stableId(site.id+'/'+(view.reveal?.target??anchor.landmark))
      const report=await page.evaluate(async id=>{
        const {graph,draw,stream,scene}=window.dreamlands
        const {renderer,buffers}=graph
        const path='/tools/verify/shots/diagnostics.ts'
        const {coverage,overdraw}=await import(path)
        const {calls,triangles,uploaded}=draw(0)
        const [landmark]=coverage()
        const gl=renderer.getContext() as WebGL2RenderingContext
        const {width,height}=buffers.visibility
        const pixels=new Uint32Array(width*height*4)
        renderer.setRenderTarget(buffers.visibility)
        gl.readBuffer(gl.COLOR_ATTACHMENT0)
        gl.readPixels(0,0,width,height,gl.RGBA_INTEGER,gl.UNSIGNED_INT,pixels)
        renderer.setRenderTarget(null)
        let count=0
        for(let j=0;j<pixels.length;j+=4) if(pixels[j]===id) count++
        const report={landmark,share:count/(width*height),triangles,calls,uploaded,overdraw:overdraw(),error:gl.getError()}
        stream.dispose()
        graph.dispose()
        renderer.dispose()
        return {...report,memory:graph.gpu.queue.memory,remaining:scene.children.length+stream.colliders.length}
      },id)
      const {landmark,share,triangles,calls,uploaded,error}=report
      verifyLocation(site.id,site.frame,landmark.position)
      assert.ok(landmark.error<.002)
      best=Math.max(best,landmark.share)
      console.log(site.id,view.name,share.toFixed(4),triangles,calls,report.overdraw)
      if(view.reveal) assert.ok(share>=view.reveal.minShare,view.name)
      assert.equal(error,0)
      assert.equal(report.remaining,0)
      assert.ok(Object.values(report.memory).every(bytes=>bytes===0))
      assert.ok(report.overdraw.opaque<=2.5 && report.overdraw.transparent<=1.5,view.name)
      assert.ok(triangles<=2500000 && calls<=800 && uploaded<=2000000)
    }
    assert.ok(best>0,site.id+' invisible')
  }
})
