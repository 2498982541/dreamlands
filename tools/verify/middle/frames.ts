import assert from 'node:assert/strict'
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { stableId } from '../../../src/core/random.ts'
import { newGame } from '../../../src/core/save.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { DreamClock } from '../../../src/core/clock.ts'
import { readSite } from '../../bake/sites.ts'
import { bundle,scratch } from '../../node/bundle.ts'
import { batch,nodeOnline,text } from '../../node/remote.ts'

declare const nextFrame:typeof requestAnimationFrame
const [out,mode,...ids]=process.argv.slice(2)
const timed=mode==='budget',final=mode==='final'
const width=timed?2560:final?1920:1024,height=width*9/16
const hours:Record<string,number[]>={
  'mt-thurai':[11,16,17.3,336],parg:[15,10,17.6,336],andahad:[11.84,9,16,336],nkraal:[15,10,17.9,336],
  'sacred-fount':[13,11,17.85,336],ogrothan:[17.8,12,13,336],
  'mt-dlareth':[17.3,11,336,336],yeiroth:[10,15,17.8,17.8],mtal:[10,15,336,17.36],
  'nithy-vash':[13,10,18.16,336],rinar:[14,11,18.01,17.97],
  'hazuth-kleg':[10,15,17.5817,336],
  'caves-of-life':[13,10,17.2,336],
}
const views=(await Promise.all(ids.map(async id=>{
  const site=await readSite(id)
  const set=site.views.slice(0,3)
  if(final||timed) set.push({...site.views[3]??site.views[2],name:'threshold'})
  return set.map(({name,eye,target},i)=>{
    const [x,y,z]=eye,dx=x-target[0],dz=z-target[2],air=i===1
    const foot=air?y:y-2
    const marker=stableId(id+'/'+site.anchors[site.owns[id]].landmark)
    return {id,marker,name:id+'-'+name,position:localToFrame(site,[x,foot,z]),air,
      hour:(hours[id]??[10,15,17.8,336])[i],yaw:site.yaw+Math.atan2(dx,dz),
      pitch:.075+Math.atan2(target[1]-foot-1.45,Math.hypot(dx,dz))}
  })
}))).flat()
type Shots=typeof views
async function expose({views,timed}:{views:Shots;timed:boolean}) {
  const {game,draw,graph,events,eye}=window.dreamlands
  const {sim,chase,stream}=game!,canvas=graph.renderer.domElement
  const gl=graph.renderer.getContext() as WebGL2RenderingContext,pixel=new Uint8Array(4)
  const {visibility}=graph.buffers
  const ids=new Uint32Array(visibility.width*visibility.height*4)
  function coverage(marker:number) {
    const {renderer}=graph,target=renderer.getRenderTarget()
    renderer.setRenderTarget(visibility)
    gl.readBuffer(gl.COLOR_ATTACHMENT0)
    gl.readPixels(0,0,visibility.width,visibility.height,gl.RGBA_INTEGER,gl.UNSIGNED_INT,ids)
    renderer.setRenderTarget(target)
    let visible=0
    for(let i=0;i<ids.length;i+=4) if(ids[i]===marker) visible++
    return visible*4/ids.length
  }
  const pictures:Blob[]=[],log:object[]=[]
  let clock:DreamClock, maxUpload=0
  events.on('tick',tick=>clock=tick.clock)
  draw(0)
  async function settle() {
    let n=0
    do {
      maxUpload=Math.max(draw(0).uploaded,maxUpload)
      await new Promise(done=>setTimeout(done,0))
      if(++n>2200) throw Error('streaming stalled')
    } while(n<9||graph.gpu.queue.pendingCount||stream.entries.some(e=>e.stream.pending))
  }
  for(const {id,marker,name,position,hour,yaw,pitch,air} of views) {
    maxUpload=0
    sim.position.set(...position)
    sim.restore({mode:air?'free':'walk',vehicle:-1,harbour:'',pitch,yaw:yaw-(air?0:.16),facing:yaw})
    clock!.hours=hour
    sim.world.contact.grounded=!air
    game!.reset()
    await settle()
    for(let i=0;i<180;i++) chase.step(sim,true)
    for(let i=0;i<(id==='mt-dlareth'?22:4);i++) events.emit('tick',{seconds:.5,clock:clock!})
    await settle()
    const sample=()=>{
      const start=performance.now(),report=draw(0)
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      return {ms:performance.now()-start,report}
    }
    if(timed) for(let i=0;i<40;i++) {
      sample()
      await new Promise(nextFrame)
    }
    const runs=Array.from({length:timed?120:1},sample)
    const ms=runs.map(r=>r.ms).sort((a,b)=>a-b)
    const {triangles,calls,memory,passes}=runs[0].report
    const costs:Record<string,{triangles:number,calls:number}>={}
    // Account for overlapping towns on the live map without instrumenting the timed draws.
    const {renderer}=graph,render=renderer.renderBufferDirect
    renderer.renderBufferDirect=function(...args) {
      const stats=renderer.info.render,t=stats.triangles,c=stats.calls
      render.apply(renderer,args)
      let node=args[4]
      while(node.parent?.parent) node=node.parent
      const bucket=costs[node.name||args[4].name]??={triangles:0,calls:0}
      bucket.triangles+=stats.triangles-t
      bucket.calls+=stats.calls-c
    }
    draw(0)
    renderer.renderBufferDirect=render
    const largest=Object.entries(costs).sort((a,b)=>b[1].triangles-a[1].triangles).slice(0,10)
    log.push({id,name,share:coverage(marker),largest,passes,eye:eye.toArray(),hour,triangles,calls,median:ms[Math.floor(ms.length/2)],p99:ms[118],
      memory:memory.geometry+memory.textures+memory.targets,maxUpload,samples:graph.colour.samples,
      size:[canvas.width,canvas.height],error:gl.getError()})
    pictures.push(await new Promise<Blob>(done=>canvas.toBlob(b=>done(b!),'image/jpeg',.957)))
  }
  const parts=[new Blob([JSON.stringify(log)]),...pictures]
  return new Blob([new Uint32Array([parts.length,...parts.map(p=>p.size)]),...parts])
}
if(!await nodeOnline()) process.exit(3)
mkdirSync(out,{recursive:true})
const state=newGame('surface',{position:views[0].position,forward:[0,0,-1],up:[0,1,0]})
state.settings.narration.automatic=false
state.settings.hints=false
const save=JSON.stringify(state,(_,v)=>v instanceof Set?[...v]:v)
const files=await bundle(process.cwd(),'index.html',join(scratch,'middle-'+mode))
const {source}=files.find(f=>f.path==='index.html')!
writeFileSync(source,readFileSync(source,'utf8').replace('<head>',
  `<head><script>localStorage.setItem('dreamlands',${JSON.stringify(save)})</script>`))
const {folder,results}=await batch('Middle '+ids[0],files,{width,height,benchmark:timed,timeoutSeconds:1200},[
  {do:'goto',path:'index.html'},
  {do:'wait',expression:'window.__READY__ === true',timeoutMs:120000},
  {do:'eval',expression:'window.nextFrame=requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;true'},
  {do:'key',action:'press',code:'Enter'},
  {do:'save',name:'middle.bin',expression:text(expose,{views,timed})},
])
const errors=results.flatMap(r=>r.console??[]).filter(m=>m.type==='error'||m.type==='pageerror')
const bytes=readFileSync(join(folder,'middle.bin'))
const count=bytes.readUInt32LE()
let offset=(1+count)*4
const file='frames-'+ids[0]+'.json'
for(let i=0;i<count;i++) {
  const data=bytes.subarray(offset,offset+=bytes.readUInt32LE(4+i*4))
  writeFileSync(join(out,i?views[i-1].name+'.jpg':file),data)
}
const report=JSON.parse(readFileSync(join(out,file),'utf8'))
for(const r of report) console.log(r.name,r.triangles,r.calls,timed?r.median:'')
assert.deepEqual(errors,[])
for(const id of ids)
  assert.ok(report.some((r:{id:string,share:number})=>r.id===id&&r.share>0),'Invisible landmark '+id)
const failures:string[]=[]
for(const r of report) {
  assert.deepEqual(r.size,[width,height])
  assert.equal(r.samples,4)
  if(r.error||r.triangles>2500000||r.calls>800||r.memory>1.4e9||r.maxUpload>2e6)
    failures.push('Hard limit '+r.name)
  if(timed&&!(r.median<=9&&r.triangles<=1500000&&r.calls<=500)) failures.push('Target '+r.name)
}
assert.deepEqual(failures,[])
