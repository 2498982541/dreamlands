import assert from 'node:assert/strict'
import { mkdirSync,readFileSync,writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { bundle,scratch } from '../../node/bundle.ts'
import { batch,nodeOnline,text } from '../../node/remote.ts'
import { readSite } from '../../bake/sites.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { newGame } from '../../../src/core/save.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { courses } from './courses.ts'

interface Start {id:string;position:Vec3;yaw:number}
async function approaches(starts:Start[]) {
  const {game,draw,graph,ui}=window.dreamlands
  const {sim,chase,stream,terrain}=game!
  const {renderer,buffers}=graph,canvas=renderer.domElement
  const gl=renderer.getContext(),pixel=new Uint8Array(4)
  const frames=[],pictures:Blob[]=[]
  function sample() {
    const start=performance.now()
    const frame=draw(0)
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    return {ms:performance.now()-start,frame}
  }
  if(!ui!.playing || buffers.colour.samples!==4 || gl.drawingBufferWidth!==2560 || gl.drawingBufferHeight!==1440)
    throw Error('Expected a playable 1440p MSAA scene')
  game!.reset()
  for(const {id,position,yaw} of starts) {
    sim.position.set(...position)
    sim.yaw=sim.facing=yaw
    sim.pitch=0
    sim.velocity.setScalar(0)
    let uploaded=0
    do {
      chase.step(sim,true)
      game!.advance(0)
      game!.prepare()
      uploaded=Math.max(uploaded,graph.gpu.queue.drain())
      await new Promise(r=>setTimeout(r,2))
    } while(stream.entries.some(e=>e.stream.pending)||!terrain.pages.supported(sim.frame,position[0],position[2]))
    if(!stream.residence.collisionReady(id)) throw Error('Missing collision at '+id)
    for(let i=0;i<60;i++) chase.step(sim,true)
    for(let i=0;i<40;i++) sample()
    const times=Array.from({length:120},sample)
    const calls=Math.max(...times.map(t=>t.frame.calls))
    const triangles=Math.max(...times.map(t=>t.frame.triangles))
    const {memory}=times.at(-1)!.frame
    uploaded=Math.max(uploaded,...times.map(t=>t.frame.uploaded))
    const ms=times.map(t=>t.ms).sort((a,b)=>a-b)
    frames.push({id,median:ms[60],p99:ms[118],calls,triangles,uploaded,memory:{...memory},error:gl.getError()})
    pictures.push(await new Promise<Blob>(resolve=>canvas.toBlob(b=>resolve(b!),'image/jpeg',.89)))
  }
  const data=[new Blob([JSON.stringify(frames)]),...pictures]
  return new Blob([new Uint32Array(data.map(b=>b.size)),...data])
}

const ids=process.argv.slice(2)
if(!await nodeOnline()) process.exit(3)
const starts:Start[]=[]
for(const id of ids.length?ids:Object.keys(courses)) {
  const site=await readSite(id)
  const [first,second]=courses[id][0]
  const yaw=site.yaw+Math.atan2(first[0]-second[0],first[2]-second[2])
  starts.push({id,position:localToFrame(site,first),yaw})
}
const files=await bundle(process.cwd(),'index.html',join(scratch,'west-app'))
const {source}=files.find(f=>f.path==='index.html')!
const save=newGame('surface',{position:starts[0].position,forward:[0,0,-1],up:[0,1,0]})
save.settings.hints=false
save.settings.narration.automatic=false
const state=JSON.stringify(save,(_,v)=>v instanceof Set?[...v]:v)
const init='<script>localStorage.setItem("dreamlands",'+JSON.stringify(state)+')</script>'
writeFileSync(source,readFileSync(source,'utf8').replace('<head>','<head>'+init))
const {folder,results}=await batch('Western approaches',files,{width:2560,height:1440,benchmark:true,timeoutSeconds:1200},[
  {do:'goto',path:'index.html'},{do:'wait',expression:'window.__READY__ === true',timeoutMs:90000},
  {do:'eval',expression:'window.requestAnimationFrame=()=>0; true'},{do:'key',action:'press',code:'Enter'},
  {do:'save',name:'walks.bin',expression:text(approaches,starts)},
])
const out=join(scratch,'west')
mkdirSync(out,{recursive:true})
const data=readFileSync(join(folder,'walks.bin'))
let at=(starts.length+1)*4
for(let i=0;i<=starts.length;i++) {
  const chunk=data.subarray(at,at+=data.readUInt32LE(i*4))
  writeFileSync(join(out,i?starts[i-1].id+'.jpg':'frames.json'),chunk)
}
const frames=JSON.parse(readFileSync(join(out,'frames.json'),'utf8'))
const errors=results.flatMap(r=>r.console??[]).filter(m=>['error','pageerror'].includes(m.type))
for(const f of frames) {
  console.log(f.id,f.median.toFixed(2),'ms',f.triangles,'triangles',f.calls,'calls')
  const {textures,targets,geometry}=f.memory
  if(f.error || f.median>9 || f.triangles>2500000 || f.calls>800 || f.uploaded>2000000 ||
    textures+targets+geometry>1400000000 || targets>640000000) errors.push(f)
}
assert.deepEqual(errors,[])
