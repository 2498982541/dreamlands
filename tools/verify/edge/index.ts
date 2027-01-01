import assert from 'node:assert/strict'
import { stableId } from '../../../src/core/random.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { west } from '../../../src/regions/basalt-pillars/range.ts'
import { site as pillars } from '../../../src/regions/basalt-pillars/site.ts'
import { site as voidSite } from '../../../src/regions/outer-void/site.ts'
import { browserCheck } from '../browser.ts'
import './sailing.ts'

await browserCheck(async (page,base,slot)=>{
  for(const site of [pillars,voidSite]) {
    await slot.next()
    await page.goto(base+'?shot='+site.id+'&w=512&h=288')
    await page.waitForFunction(()=>window.__READY__,undefined,{timeout:90000})
    let share=0
    const views=[...site.views]
    if(site===pillars) views.push({name:'along the lip',eye:[west+25,10,50],target:[west-34,10,131],fov:50})
    for(const view of views) {
      const r=await page.evaluate(async ({position,view,target})=>{
        const path='/tools/verify/shots/diagnostics.ts'
        const diagnostics:typeof import('../shots/diagnostics.ts')=await import(path)
        const {camera,eye,draw,graph}=window.dreamlands
        eye.set(...position)
        camera.fov=view.fov
        camera.lookAt(view.target[0]-view.eye[0],view.target[1]-view.eye[1],view.target[2]-view.eye[2])
        const {triangles,calls,memory,uploaded}=draw(0)
        const [anchor]=diagnostics.coverage()
        const gl=graph.renderer.getContext() as WebGL2RenderingContext
        let seen=0
        if(view.reveal) {
          const {width,height}=graph.buffers.visibility
          const pixels=new Uint32Array(width*height*4)
          graph.renderer.setRenderTarget(graph.buffers.visibility)
          gl.readBuffer(gl.COLOR_ATTACHMENT0)
          gl.readPixels(0,0,width,height,gl.RGBA_INTEGER,gl.UNSIGNED_INT,pixels)
          graph.renderer.setRenderTarget(null)
          for(let i=0;i<pixels.length;i+=4) if(pixels[i]===target) seen++
          seen/=width*height
        }
        const {opaque,transparent}=diagnostics.overdraw()
        return {triangles,calls,memory,uploaded,opaque,transparent,anchor,seen,error:gl.getError()}
      },{view,position:localToFrame(site,view.eye),target:stableId(view.reveal?.target.startsWith('world/') ? view.reveal.target : site.id+'/'+view.reveal?.target)})
      const bytes=r.memory.geometry+r.memory.textures+r.memory.targets
      // The single full-screen veil is outside the scene traversal.
      const layers=1+r.transparent
      console.log(view.name,r.triangles,r.calls,bytes,r.opaque.toFixed(3),layers.toFixed(3),r.anchor.share.toFixed(4))
      if(view.reveal) assert.ok(r.seen>=view.reveal.minShare,view.name+' reveal '+r.seen)
      assert.ok(r.anchor.error<.002 && r.error===0,view.name)
      assert.ok(r.triangles<=2500000 && r.calls<=800 && bytes<=1400000000 && r.uploaded<=2000000,view.name)
      assert.ok(r.opaque<=2.5 && layers<=1.5,view.name)
      share=Math.max(share,r.anchor.share)
    }
    assert.ok(share>.014,site.id+' landmark')
    await slot.next()
    const reload=await page.evaluate(async ()=>{
      const {stream,graph,draw}=window.dreamlands
      const level=stream.lod!
      stream.unload()
      const load=stream.request(level)
      let peak=0
      while(stream.state!=='active') {
        await new Promise(requestAnimationFrame)
        if(graph.gpu.queue.pendingCount) peak=Math.max(peak,draw(0).uploaded)
      }
      await load
      const final=draw(0)
      stream.dispose()
      graph.dispose()
      return {upload:Math.max(peak,final.uploaded),live:graph.gpu.queue.memory}
    })
    console.log(site.id,reload)
    assert.ok(reload.upload>0 && reload.upload<=2000000 && Object.values(reload.live).every(n=>n===0))
  }
})
