import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { stableId } from '../../../src/core/random.ts'
import { unitLimit, uploadLimit } from '../../../src/core/assets.ts'
import { site } from '../../../src/regions/celephais/site.ts'
import { alarm, cpuLimit, marked } from '../shots/cpu.ts'
import { instrument } from '../shots/transfers.ts'
import { nodeCheck } from '../node.ts'
import { manifests, walk } from './walk.ts'

const selected=process.argv.slice(2)
for (const part of selected) assert.ok(part==='walk'||site.views.some(v=>v.name===part),'unknown city check '+part)
if(!selected.length||selected.includes('walk')) await walk()
let houses=0
for (const {meshes} of manifests) for(const m of meshes) {
  assert.equal(Object.keys(m.lods).length,4)
  for(const chunks of Object.values(m.lods)) for(const chunk of chunks) assert.ok(chunk.bytes<=unitLimit)
  assert.ok(m.lods[0].reduce((n,c)=>n+c.triangles,0)<=150000,m.name)
  if(m.name.startsWith('house-')) for(const cell of m.cells!) houses+=cell.count
}
console.log(houses,'houses')
const failures:string[]=[]
const out='build/shots/celephais'
mkdirSync(out,{recursive:true})
// The software renderer no longer draws the whole world in time.
if (selected.some(name=>name!=='walk') || !selected.length) await nodeCheck('Views of Celephais',
  { pages:['tools/verify/celephais/view.html'],modules:['/tools/verify/shots/diagnostics.ts'] },async (page,url)=>{
  await page.addInitScript(instrument)
  for (const [i,{name,reveal}] of site.views.entries()) {
    if (selected.length && !selected.includes(name)) continue
    const {target,minShare}=reveal!
    const id=target==='bridge-arch-60'?'celephais-orchards':target==='wharf-20'?'celephais-quays':'celephais'
    await page.goto(url+'tools/verify/celephais/view.html?shot=celephais&view='+i+'&w=2560&h=1440')
    await page.waitForFunction(()=>window.__READY__,null,{timeout:180000})
    const data=await page.evaluate(async hash=>{
      const {graph,draw}=window.dreamlands
      const path='/tools/verify/shots/diagnostics.ts'
      const {steady,overdraw}:typeof import('../shots/diagnostics.ts')=await import(path)
      // The node passes on finite numbers only.
      const budget={...draw(0),cpuMs:0}
      // A frozen clock would spare the crowd its movement.
      performance.clearMarks()
      steady(()=>draw(1/60))
      const marks=performance.getEntriesByType('mark').map(m=>[m.name,m.startTime] as const)
      const {renderer,buffers}=graph
      const gl=renderer.getContext() as WebGL2RenderingContext
      renderer.setRenderTarget(buffers.visibility)
      const {width,height}=buffers.visibility
      const ids=new Uint32Array(width*height*4)
      gl.readBuffer(gl.COLOR_ATTACHMENT0)
      gl.readPixels(0,0,width,height,gl.RGBA_INTEGER,gl.UNSIGNED_INT,ids)
      renderer.setRenderTarget(null)
      let count=0
      for(let j=0;j<ids.length;j+=4) if(ids[j]===hash) count++
      return { marks,budget,samples:buffers.colour.samples,share:count/(width*height),width,height,peak:graph.gpu.queue.peak,
        layers:overdraw() as {opaque:number; transparent:number},error:gl.getError() }
    },stableId(id+'/'+target))
    data.budget.cpuMs=marked(data.marks)
    const {budget:b,share,width,height,peak,layers,error}=data
    assert.deepEqual([width,height,data.samples,error],[2560,1440,4,0])
    console.log(name,b.triangles,b.calls,peak,'bytes',layers.opaque.toFixed(3),'opaque',share.toFixed(6),target)
    writeFileSync(out+'/'+name+'.json',JSON.stringify({...data,marks:undefined},null,2))
    await page.screenshot({path:out+'/'+name+'.png'})
    if(!(share>=minShare)) failures.push(name+' reveal '+share+' < '+minShare)
    alarm(name,b.cpuMs)
    const limits=[
      ['calls',b.calls,800],['triangles',b.triangles,2500000],['gpu',peak,1400000000],
      ['targets',b.memory.targets,800000000],['upload',b.uploaded,uploadLimit],
      ['cpu',b.cpuMs,cpuLimit],['opaque',layers.opaque,2.5],['transparent',layers.transparent,1.5],
    ] as const
    for(const [key,value,max] of limits) if(!(value<=max)) failures.push(name+' '+key+' '+value+' > '+max)
  }
})
assert.deepEqual(failures,[])
