import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { uploadLimit } from '../../../src/core/assets.ts'
import type { DreamClock } from '../../../src/core/clock.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { newGame } from '../../../src/core/save.ts'
import { readSite } from '../../bake/sites.ts'
import { bundle, scratch } from '../../node/bundle.ts'
import { batch, nodeOnline, text } from '../../node/remote.ts'
import { pictures } from './pictures.ts'
import { courses } from './courses.ts'

declare const rimFrame:typeof requestAnimationFrame

const views=(await Promise.all(Object.entries(pictures).map(async ([id,poses])=>{
  const site=await readSite(id)
  return poses.map(([x,y,z,a,b,c,hour,fly,look],i)=>({
    name:id+'-'+i,position:localToFrame(site,[x,y,z]),hour,fly,look,
    yaw:Math.atan2(x-a,z-c)+site.yaw,pitch:Math.atan2(b-y-1.45,Math.hypot(x-a,z-c))+.068,
  }))
}))).flat()

// Keep the normal chase camera and the full set of streamed neighbours in the measurement.
async function measure(poses:typeof views) {
  const {game,draw,graph,events}=window.dreamlands
  const {sim,chase,stream}=game!, canvas=graph.renderer.domElement
  const gl=graph.renderer.getContext(), pixel=new Uint8Array(4)
  let clock:DreamClock,maxUpload=0
  events.on('tick',tick=>clock=tick.clock)
  async function settle() {
    let n=0
    do {
      maxUpload=Math.max(draw(0).uploaded,maxUpload)
      await new Promise(done=>setTimeout(done,0))
      if(++n>1500) throw Error('streaming stalled')
    } while(n<9 || graph.gpu.queue.pendingCount || stream.entries.some(e=>e.stream.pending))
  }
  function sample() {
    const start=performance.now(),frame=draw(0)
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    return {ms:performance.now()-start,frame}
  }
  draw(0)
  const rows=[],prints:Blob[]=[]
  for(const {name,position,hour,yaw,pitch,fly,look} of poses) {
    sim.position.set(...position)
    sim.restore({mode:fly?'free':'walk',vehicle:-1,harbour:'',pitch,yaw:yaw-(fly?0:.16),facing:yaw,fleet:[]})
    clock!.hours=hour
    sim.world.contact.grounded=!fly
    game!.reset()
    await settle()
    for(let j=0;j<190;j++) chase.step(sim,true)
    if(look) {
      sim.yaw+=Math.PI
      events.emit('tick',{seconds:.12,clock:clock!})
      sim.yaw-=Math.PI
    }
    events.emit('tick',{seconds:.06,clock:clock!})
    await settle()
    for(let i=0;i<40;i++) {
      sample()
      await new Promise(rimFrame)
    }
    const runs=Array.from({length:120},sample)
    const ms=runs.map(r=>r.ms).sort((a,b)=>a-b)
    const {triangles,calls,memory}=runs.at(-1)!.frame
    // Shadow cascades rotate across frames. Check the peak as well as a usual draw.
    const faces=runs.map(r=>r.frame.triangles).sort((a,b)=>a-b)
    const draws=runs.map(r=>r.frame.calls).sort((a,b)=>a-b)
    rows.push({name,median:ms[60],p99:ms[118],triangles,calls,
      usualTriangles:faces[60],usualCalls:draws[60],peakTriangles:faces[119],peakCalls:draws[119],targets:memory.targets,
      memory:memory.geometry+memory.textures+memory.targets,maxUpload,samples:graph.colour.samples,
      size:[canvas.width,canvas.height],error:gl.getError()})
    prints.push(await new Promise<Blob>(done=>canvas.toBlob(b=>done(b!),'image/jpeg',.96)))
  }
  const images=new Blob([new Uint32Array(prints.map(p=>p.size)),...prints])
  Object.assign(window,{rimImages:images})
  return rows
}

assert.deepEqual(Object.keys(pictures).sort(),Object.keys(courses).sort())
if(!await nodeOnline()) process.exit(3)
const state=newGame('surface',{position:views[0].position,forward:[0,0,-1],up:[0,1,0]})
state.settings.narration.automatic=false
state.settings.hints=false
const save=JSON.stringify(state,(_,v)=>v instanceof Set?[...v]:v)
const files=await bundle(process.cwd(),'index.html',join(scratch,'rim-timing'))
const {source}=files.find(f=>f.path==='index.html')!
writeFileSync(source,readFileSync(source,'utf8').replace('<head>',
  `<head><script>localStorage.setItem('dreamlands',${JSON.stringify(save)})</script>`))
const {folder,results}=await batch('Rim views',files,{width:2560,height:1440,benchmark:true,timeoutSeconds:1800},[
  {do:'goto',path:'index.html'},
  {do:'wait',expression:'window.__READY__ === true',timeoutMs:120000},
  {do:'eval',expression:'window.rimFrame=requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;true'},
  {do:'key',action:'press',code:'Enter'},
  {do:'eval',expression:text(measure,views)},
  {do:'save',name:'rim.bin',expression:'window.rimImages'},
])
const report:Awaited<ReturnType<typeof measure>>=results.at(-2)!.value
const out=join(scratch,'rim')
mkdirSync(out,{recursive:true})
writeFileSync(join(out,'frames.json'),JSON.stringify(report))
const photos=readFileSync(join(folder,'rim.bin'))
let start=4*report.length
for(const [i,r] of report.entries()) {
  const end=start+photos.readUInt32LE(4*i)
  writeFileSync(join(out,r.name+'.jpg'),photos.subarray(start,end))
  start=end
}
assert.deepEqual(results.flatMap(r=>r.console??[]).filter(m=>m.type==='error'||m.type==='pageerror'),[])
assert.deepEqual(report.map(r=>r.name),views.map(v=>v.name))
const failures:string[]=[]
for(const r of report) {
  console.log(r.name,r.median,'ms',r.calls,'calls',r.triangles,'triangles')
  assert.deepEqual(r.size,[2560,1440])
  assert.equal(r.samples,4)
  if(r.error || !(r.median<=11 && r.calls<=500 && r.triangles<=1_500_000 &&
    r.usualCalls<=500 && r.usualTriangles<=1_500_000 && r.peakCalls<=800 && r.peakTriangles<=2_500_000 &&
    r.targets<=640e6 && r.memory<=1.4e9 && r.maxUpload<=uploadLimit)) failures.push(r.name)
}
assert.deepEqual(failures,[])
