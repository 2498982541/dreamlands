import { play } from './play.ts'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { site as quarry } from '../../../src/regions/giant-quarry/site.ts'
import { site as path } from '../../../src/regions/onyx-path/site.ts'
import { nodeCheck } from '../node.ts'
import { verifyWalk } from './walk.ts'

const part=process.argv[2]
const sites=[quarry,path]
if(part) assert.ok(['walk','play',...sites.flatMap(s=>[s.id,...s.views.map(v=>v.name)])].includes(part),'unknown quarry check '+part)
if(!part || part==='walk') verifyWalk()
const out='build/shots/quarry'
mkdirSync(out,{recursive:true})
const results:unknown[]=[]
const errors:string[]=[]
if(part!=='walk') await nodeCheck('The quarry',{ modules:['/tools/verify/routes/live.ts','/tools/verify/shots/diagnostics.ts'] },async (page,base)=>{
  if(!part || part==='play') await play(page,base)
  if(part==='play') return
  for (const site of sites) {
    const views=site.views.filter(v=>!part || part===site.id || part===v.name)
    if (!views.length) continue
    await page.goto(base+'?shot='+site.id+'&w=800&h=450')
    await page.waitForFunction(()=>window.__READY__,null,{polling:100,timeout:150000})
    for(const view of views) {
      const {name,fov,eye,target,reveal}=view
      const metrics=await page.evaluate(async data=>{
        const {camera,eye,draw,graph}=window.dreamlands
        const util='/tools/verify/shots/diagnostics.ts'
        const {coverage,overdraw}=await import(util)
        eye.set(...data.position)
        camera.fov=data.fov
        camera.lookAt(data.dx,data.dy,data.dz)
        const {triangles,calls,memory,uploaded}=draw(0)
        const anchors=coverage()
        const {opaque,transparent}=overdraw()
        const error=graph.renderer.getContext().getError()
        return {triangles,calls,memory,uploaded,opaque,transparent,error,anchors}
      },{position:localToFrame(site,eye),dx:target[0]-eye[0],dy:target[1]-eye[1],dz:target[2]-eye[2],fov})
      results.push({name,...metrics})
      const {triangles,calls,memory,uploaded,opaque,transparent,error,anchors}=metrics
      const mb=(memory.geometry+memory.textures+memory.targets)/1e6
      console.log(name,triangles,'triangles',calls,'calls',mb.toFixed(1),'MB',opaque.toFixed(2),'layers',anchors[0].share.toFixed(4),'share')
      if(triangles<=3 || triangles>1.5e6 || calls>800 || mb>1400 || uploaded>2e6 ||
        opaque<.1 || opaque>2.5 || transparent>1.5 || error || anchors[0].error>.002 ||
        reveal && anchors[0].share<reveal.minShare) errors.push(name)
    }
    const memory=await page.evaluate(()=>{
      const {stream,graph}=window.dreamlands
      stream.dispose()
      graph.dispose()
      graph.renderer.dispose()
      return graph.gpu.queue.memory
    })
    assert.ok(Object.values(memory).every(bytes=>bytes===0),JSON.stringify(memory))
  }
})
if (results.length) writeFileSync(out+'/'+(part??'views')+'.json',JSON.stringify(results,null,2))
assert.deepEqual(errors,[])
