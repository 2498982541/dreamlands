import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { DreamClock } from '../../../src/core/clock.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { drive, lane, pew, slope, turf } from '../../../src/regions/kuranes-manor/plan.ts'
import { readSite, siteIds } from '../../bake/sites.ts'
import { bundle, scratch } from '../../node/bundle.ts'
import { batch, nodeOnline, text } from '../../node/remote.ts'

interface Stop { name:string; feet:Vec3; yaw:number; pitch:number; hour:number }
type Stance=[string,number,number,number,number,number,number,number]
const manor:Stance[]=[
  ['court',.2,0,21,0,0,.205,14],['garden',-1.46,0,20,0,1,.205,17.9],
  ['gate',0,drive(39),39,0,2,.37,11],['library',5.11,.54,1.66,10,-.21,-.09,17.88],
  ['sea-window',9.43,.54,-1.71,62,-10,-.22,12],['door',1.72,0,10,0,4,.12,19.5],
  ['church',45,turf(45,-1.1),-1.1,58.2,7.6,.36,15],['chapel',59,pew,12,59,21,.22,17.95],['village',36,slope(36),lane(36),72,-18,-.26,13.5],
  ['steep',83,slope(83),lane(83),67,-20.5,.32,18.29],['slip',99.56,-27.86,-12.8,102.2,-24,-.13,11],
]
async function photograph(stops:Stop[]) {
  const {game,events,graph,draw,eye,ui}=window.dreamlands
  const {sim,stream,chase}=game!
  const canvas=graph.renderer.domElement
  const blobs:Blob[]=[],rows:object[]=[]
  let clock:DreamClock
  const failures:string[]=[]
  window.onunhandledrejection=e=>failures.push(e.reason.stack)
  const off=events.on('tick',e=>clock=e.clock)
  for(const stop of stops) {
    const {feet,yaw,pitch,hour,name}=stop
    sim.frame='surface'
    sim.mode='walk'
    sim.velocity.set(0,0,0)
    sim.position.set(...feet)
    sim.facing=sim.yaw=yaw
    sim.pitch=pitch
    game!.reset()
    for(let i=0;i<100;i++) chase.step(sim,true)
    draw(0)
    clock!.hours=13*24+hour
    const end=performance.now()+90000
    for(let quiet=0;quiet<10;) {
      draw(0)
      await new Promise(done=>setTimeout(done,0))
      graph.gpu.queue.drain()
      if(failures.length)throw Error(failures[0])
      quiet=stream.entries.some(e=>e.stream.pending)||graph.gpu.queue.pendingCount?0:quiet+1
      if(performance.now()>end) throw Error(name+' stalled loading '+graph.gpu.queue.pendingCount+' '+stream.entries.filter(e=>e.stream.pending).map(e=>e.site.id+'/'+e.stream.state))
    }
    sim.position.y=sim.world.contact.support(sim.frame,sim.position)
    for(let i=0;i<120;i++) chase.step(sim,true)
    for(let i=0;i<10;i++)draw(1/60)
    let arrival
    if(name==='kuranes-manor-court'){
      const deadline=performance.now()+7000
      while(!ui!.audio.narration.current&&performance.now()<deadline) {
        await new Promise(done=>setTimeout(done,60))
        draw(0)
      }
      arrival={current:ui!.audio.narration.current?.id,audio:ui!.audio.ctx.state,
        share:ui!.sight.visibleShare('tanarian-hills','trevor-towers')}
    }
    const renderer=graph.renderer,render=renderer.renderBufferDirect
    let own=0,ownCalls=0
    renderer.renderBufferDirect=(a,b,c,d,object,g)=>{
      const before=renderer.info.render.triangles
      render.call(renderer,a,b,c,d,object,g)
      for(let node=object;node;node=node.parent!) if(name.startsWith(node.name+'-')&&node.name){
        own+=renderer.info.render.triangles-before
        ownCalls++
        break
      }
    }
    const {calls,triangles,passes}=draw(0)
    renderer.renderBufferDirect=render
    rows.push({name,calls,triangles,passes,own,ownCalls,arrival,feet:sim.position.toArray(),eye:eye.toArray(),hour})
    blobs.push(await new Promise<Blob>(done=>canvas.toBlob(b=>done(b!),'image/jpeg',.94)))
  }
  off()
  const parts=[new Blob([JSON.stringify(rows)]),...blobs]
  return new Blob([new Uint32Array([parts.length,...parts.map(p=>p.size)]),...parts])
}

const [out,...chosen]=process.argv.slice(2)
const targets=chosen.length?chosen:siteIds.filter(id=>id.startsWith('wayside-')||id==='kuranes-manor')
if(!await nodeOnline())process.exit(3)
const files=await bundle(process.cwd(),'index.html',join(scratch,'gallery'))
const stops:Stop[][]=[]
for(const id of targets) {
  const site=await readSite(id)
  const marks:Stance[]=id==='kuranes-manor'?manor:site.views.map(({name,eye,target},i):Stance=>{
    const [x,y,z]=site.anchors[name].position,[a,b,c]=target
    const pitch=.075+Math.atan2(b-eye[1],Math.hypot(a-eye[0],c-eye[2]))
    const night=['wayside-censer','wayside-inn','wayside-beacon','wayside-orrery','wayside-globe']
    return [name,x,y,z,a,c,pitch,i?night.includes(id)?18.42:17.86:13.5]
  })
  stops.push(marks.map(([label,x,y,z,a,b,pitch,hour])=>({name:id+'-'+label,feet:localToFrame(site,[x,y,z]),yaw:site.yaw+Math.atan2(x-a,z-b),pitch,hour})))
}
const {folder,results}=await batch('Wayside walks',files,{width:1920,height:1080,timeoutSeconds:3000},[
  {do:'goto',path:'index.html?tier=ultra'},
  {do:'wait',expression:'window.__READY__ === true',timeoutMs:90000},
  {do:'eval',expression:'window.requestAnimationFrame=()=>0;true'},
  {do:'key',action:'press',code:'Enter'},
  ...stops.map((group,i)=>({do:'save',name:i+'.bin',expression:text(photograph,group)})),
])
mkdirSync(out,{recursive:true})
const frames=[]
for(const [i,group] of stops.entries()) {
  const data=readFileSync(join(folder,i+'.bin'))
  let offset=4*(data.readUInt32LE()+1)
  for(let j=0;j<=group.length;j++) {
    const bytes=data.subarray(offset,offset+=data.readUInt32LE(4+j*4))
    if(!j) frames.push(...JSON.parse(bytes.toString()))
    else writeFileSync(join(out,group[j-1].name+'.jpg'),bytes)
  }
}
writeFileSync(join(out,'frames.json'),JSON.stringify(frames,null,2))
console.table(frames.map(({name,calls,triangles})=>({name,calls,triangles})))
for(const {arrival} of frames)if(arrival){
  console.log('Walking arrival',arrival)
  assert.equal(arrival.current,'kuranes-england')
  assert.equal(arrival.audio,'running')
  assert.ok(arrival.share>=.008)
}
const errors=results.flatMap(r=>r.console??[]).filter(m=>['error','pageerror'].includes(m.type))
assert.deepEqual(errors.slice(0,4),[])
for(const f of frames) assert.ok(f.calls<=800&&f.triangles<=2500000,f.name)
