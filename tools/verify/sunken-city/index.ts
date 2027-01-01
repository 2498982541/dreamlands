import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { DreamClock } from '../../../src/core/clock.ts'
import { stableId } from '../../../src/core/random.ts'
import { newGame } from '../../../src/core/save.ts'
import { origin } from '../../../src/regions/sunken-city/plan.ts'
import { bundle, scratch } from '../../node/bundle.ts'
import { batch, nodeOnline, text } from '../../node/remote.ts'
import { start, step } from '../routes/slice.ts'
import { walk } from './walk.ts'

async function course({x,z,time,sailorId}:{x:number,z:number,time:boolean,sailorId:number}) {
  const {game,draw,events,graph,eye}=window.dreamlands
  const {sim,stream}=game!,p=sim.position
  const canvas=graph.renderer.domElement
  const gl=graph.renderer.getContext() as WebGL2RenderingContext,pixel=new Uint8Array(4)
  const shots:Promise<Blob>[]=[],frames:object[]=[],held=new Set<string>()
  let clock!:DreamClock,ticks=0
  events.on('tick',t=>clock=t.clock)
  function check(ok:boolean,name:string) {
    if(!ok) throw Error([name,sim.mode,ticks,p.x-x,p.y,p.z-z].join(' '))
  }
  function keys(...codes:string[]) {
    for(const code of held) if(!codes.includes(code)) {
      window.dispatchEvent(new KeyboardEvent('keyup',{code}))
      held.delete(code)
    }
    for(const code of codes) if(!held.has(code)) {
      window.dispatchEvent(new KeyboardEvent('keydown',{code}))
      held.add(code)
    }
  }
  async function settle() {
    do {
      const frame=draw(0)
      check(frame.uploaded<=2e6,'upload')
      await new Promise(done=>setTimeout(done,0))
    } while(stream.entries.some(e=>e.stream.pending))
  }
  async function advance(n:number) {
    for(let i=0;i<n;i++) {
      while(!game!.advance(1/60)) await settle()
      ticks++
      if(ticks%5===0) {
        clock.step(5/60)
        events.emit('tick',{seconds:5/60,clock})
      }
      if(ticks%150===0 || sim.authority==='waiting') await settle()
      check(sim.mode!=='waking','wake')
    }
  }
  async function picture(name:string,yaw:number,pitch:number,timed=false) {
    sim.yaw=yaw
    sim.pitch=pitch
    await advance(5)
    await settle()
    const frame=()=>{
      const at=performance.now()
      draw(0)
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      return performance.now()-at
    }
    let median
    if(time&&timed) {
      for(let j=0;j<40;j++) frame()
      const runs=Array.from({length:120},frame).sort((a,b)=>a-b)
      median=+runs[60].toFixed(2)
    } else for(let j=0;j<7;j++) draw(0)
    const {triangles,calls,memory:{geometry,textures,targets}}=draw(0)
    check(graph.colour.samples===4,'measurement MSAA')
    frames.push({name,median,triangles,calls,bytes:geometry+textures+targets,eye:eye.toArray(),position:p.toArray(),hour:clock.hours})
    if(name==='bound'||name==='gate') {
      const target=graph.buffers.visibility
      const {width,height}=target
      const ids=new Uint32Array(width*height*4)
      graph.renderer.setRenderTarget(target)
      gl.readBuffer(gl.COLOR_ATTACHMENT0)
      gl.readPixels(0,0,width,height,gl.RGBA_INTEGER,gl.UNSIGNED_INT,ids)
      graph.renderer.setRenderTarget(null)
      let seen=0
      for(let i=0;i<ids.length;i+=4) if(ids[i]===sailorId) seen++
      check(name==='bound'?seen>=60:seen===0,name+' sailor pixels '+seen)
    }
    if(!time) shots.push(new Promise(done=>canvas.toBlob(b=>done(b!),'image/jpeg',.96)))
  }
  async function go(u:number,v:number) {
    let best=Infinity,idle=0
    while(true) {
      const dx=x+u-p.x,dz=z+v-p.z,d=Math.hypot(dx,dz)
      if(d<.21) break
      if(d<best-.025) { best=d; idle=0 }
      check(++idle<140,'held going to '+[u,v])
      sim.yaw=Math.atan2(-dx,-dz)
      const brake=Math.hypot(sim.velocity.x,sim.velocity.z)**2/32
      if(d<brake+.075) keys()
      else if(d<2.5) keys('KeyW')
      else keys('KeyW','ShiftLeft')
      await advance(1)
    }
    keys()
    await advance(29)
  }

  await settle()
  check(graph.buffers.colour.samples===4,'MSAA')
  const pi=Math.PI
  await advance(100)
  await picture('daylight',pi,-.52)
  clock.hours=330
  await picture('dusk',pi,-.29)
  clock.hours=336
  await picture('north',pi,-1.01)
  sim.yaw=pi
  keys('KeyW')
  // She creeps over the city, so there is no way left on her to carry her in.
  while(sim.vehicle!.position.z-z< -4) {
    check(ticks<1500,'ship stalled')
    await advance(1)
  }
  await picture('over-dome',pi,-1.03,true)
  keys()
  await advance(200)
  check(!!sim.interaction(),'missed ship')
  await picture('moonlit-water',.36,-.72,true)
  await picture('roof-shadow',-1.88,-1.14)
  await picture('shadow',2.71,-1.19)
  sim.yaw=0
  sim.pitch=-.12
  keys('KeyF')
  await advance(1)
  keys()
  for(const [i,t] of [.28,.48,.68,.84].entries()) {
    while(sim.journey!.progress<t) await advance(1)
    await picture('dive-'+i,[.72,1.06,1.42,1.69][i],[.0,.02,.18,.22][i],i===1)
  }
  while(sim.journey) await advance(1)
  await advance(90)
  check(sim.mode==='walk','no landing')
  await picture('landing',pi/2,.24,true)
  await go(-4,-41)
  await picture('keel',-2.8,.36)
  await go(-4,-48)
  await go(-20,-48)
  await picture('sanctuary',1.82,.31,true)
  await go(-24,-48)
  await picture('oculus',2.58,.61)
  await go(-24,-21)
  await picture('avenue',3.31,.095,true)
  await go(-24,-1)
  await picture('guardian',.66,.39)
  await go(-24,16)
  await picture('temple',.18,.13,true)
  await picture('square',pi-.21,.02)
  await go(-24,28)
  await go(-18,34)
  await go(13,34)
  await picture('houses',-pi/2,.14)
  await go(13,56)
  await go(6,71)
  await picture('hill',pi,.25,true)
  await go(4,76)
  await go(4,86)
  await picture('towers',pi,.22)
  await go(4,92)
  await picture('bound',pi,.14,true)
  const sailor=window.dreamlands.scene.getObjectByName('oriab')!
  check(sailor.visible,'missing distant sailor')
  await go(13,103)
  await picture('gate',pi,.2)
  check(!sailor.visible,'sailor seen in close-up')
  await go(13,114)
  await picture('court',pi+.21,.28,true)
  await go(3,115)
  await picture('fish',.28,.19)
  clock.hours=348
  await picture('round-windows',.83,.23)
  await go(13,114)
  await go(13,104)
  await go(4,92)
  await go(4,78)
  await picture('suburbs',1.01,-.18)
  await go(13,56)
  await go(13,34)
  await go(0,34)
  await go(0,-14)
  clock.hours=354
  await picture('way-up',0,.32)
  await go(0,-48)
  keys('KeyF')
  await advance(5)
  keys()
  while(sim.journey) await advance(1)
  check(sim.mode==='aboard','failed return')
  const parts=[new Blob([JSON.stringify(frames)]),...await Promise.all(shots)]
  return new Blob([new Uint32Array([parts.length,...parts.map(p=>p.size)]),...parts])
}

const [mode='check',out=join(scratch,'sunken')]=process.argv.slice(2)
if(mode!=='pictures') walk()
if(mode==='walk') process.exit(0)
if(!await nodeOnline()) process.exit(3)
const [x,,z]=origin
const sim=start([x,2,z])
step(sim,{act:true},55)
sim.vehicle!.position.z-=72
sim.vehicle!.yaw=sim.yaw=sim.facing=Math.PI
sim.position.z-=72
const state=newGame('surface',{position:sim.position.toArray(),forward:[0,0,1],up:[0,1,0]})
state.travel=sim.snapshot()
state.settings.hints=false
state.settings.narration.automatic=false
state.hours=348
const save=JSON.stringify(state,(_,v)=>v instanceof Set?[...v]:v)
const files=await bundle(process.cwd(),'index.html',join(scratch,'sunken-'+mode))
const {source}=files.find(f=>f.path==='index.html')!
const html=readFileSync(source,'utf8')
writeFileSync(source,html.replace('<head>',`<head><script>localStorage.setItem('dreamlands',${JSON.stringify(save)})</script>`))
const time=mode==='check'
const width=time?2560:1920
const {folder,results}=await batch('Sunken City '+mode,files,{width,height:width*9/16,benchmark:time,timeoutSeconds:900},[
  {do:'goto',path:'index.html'},
  {do:'wait',expression:'window.__READY__ === true',timeoutMs:60000},
  {do:'eval',expression:'window.requestAnimationFrame=()=>0; true'},
  {do:'key',action:'press',code:'Enter'},
  {do:'save',name:'course.bin',expression:text(course,{x,z,time,sailorId:stableId('sunken-city/oriab')})},
])
const errors=results.flatMap(r=>r.console??[]).filter(m=>['pageerror','error'].includes(m.type)||m.text.includes('GL_INVALID'))
assert.deepEqual(errors,[])
const data=readFileSync(join(folder,'course.bin'))
let offset=(1+data.readUInt32LE())*4
const part=(i:number)=>data.subarray(offset,offset+=data.readUInt32LE(4+4*i))
const report=part(0)
mkdirSync(out,{recursive:true})
writeFileSync(join(out,'frames.json'),report)
interface Frame { name:string; triangles:number; calls:number; median?:number; bytes:number }
const frames:Frame[]=JSON.parse(report.toString())
for(const [i,f] of frames.entries()) {
  if(!time) writeFileSync(join(out,f.name+'.jpg'),part(i+1))
  console.log(f.name,f.triangles,f.calls,Math.round(f.bytes/1e6)+' MB',f.median??'')
}
for(const f of frames) {
  assert.ok(f.triangles<=3_000_000&&f.calls<=800&&f.bytes<=1.4e9,f.name)
  if(f.median!==undefined) assert.ok(f.median<=13,f.name+' '+f.median+' ms')
}
const middle=Math.floor(frames.length/2)
assert.ok(frames.map(f=>f.triangles).sort((a,b)=>a-b)[middle]<=1_500_000)
assert.ok(frames.map(f=>f.calls).sort((a,b)=>a-b)[middle]<=500)
