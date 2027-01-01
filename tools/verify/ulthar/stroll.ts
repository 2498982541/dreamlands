import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { DreamClock } from '../../../src/core/clock.ts'
import { ground } from '../../../src/regions/ulthar/plan.ts'
import { site } from '../../../src/regions/ulthar/site.ts'
import { bundle, scratch } from '../../node/bundle.ts'
import { batch, nodeOnline, text } from '../../node/remote.ts'
import { balcony, tour, ways } from './ways.ts'

// The same ways in the real game on the render node, with its own camera, streaming and input.
const trips=Object.entries({...ways,balcony,tour}).map(([name,way])=>({name,way:way.map(([x,z,y],i)=>
  localToFrame(site,[x,i||y===undefined?ground(x,z)+.5:y+.5,z]))}))

async function travel(trips:{name:string;way:number[][]}[]) {
  const {game,draw,events,graph}=window.dreamlands, {sim,stream}=game!, p=sim.position
  const canvas=graph.renderer.domElement, held=new Set<string>(), pictures:Promise<Blob>[]=[], frames:object[]=[]
  let clock:DreamClock, ticks=0
  events.on('tick',t=>clock=t.clock)
  function keys(...wanted:string[]) {
    for(const code of [...held]) if(!wanted.includes(code)) { window.dispatchEvent(new KeyboardEvent('keyup',{code})); held.delete(code) }
    for(const code of wanted) if(!held.has(code)) { window.dispatchEvent(new KeyboardEvent('keydown',{code})); held.add(code) }
  }
  function aim(yaw:number) {
    const d=yaw-sim.yaw
    canvas.dispatchEvent(new PointerEvent('pointermove',{buttons:1,bubbles:true,
      movementX:Math.round(-Math.atan2(Math.sin(d),Math.cos(d))/.003),movementY:Math.round((sim.pitch+.06)/.003)}))
  }
  async function settle() {
    do {
      draw(0)
      await new Promise(resolve=>setTimeout(resolve,0))
      graph.gpu.queue.drain()
    } while(stream.entries.some(e=>e.stream.pending))
  }
  async function step(n=1) {
    for(let i=0;i<n;i++) {
      while(!game!.advance(1/60)) await settle()
      if(++ticks%5===0) { clock?.step(5/60); events.emit('tick',{seconds:5/60,clock}) }
    }
  }
  async function capture(label:string) {
    await settle()
    const {calls,triangles}=draw(0)
    frames.push({label,at:p.toArray().map(Math.round),calls,triangles})
    pictures.push(new Promise(done=>canvas.toBlob(b=>done(b!),'image/jpeg',.88)))
    await new Promise(resolve=>setTimeout(resolve,0))
  }
  keys('Space','KeyW','ShiftLeft')
  await step()
  while(sim.journey) await step()
  keys()
  for(const {name,way} of trips) {
    p.set(way[0][0],way[0][1],way[0][2])
    sim.velocity.setScalar(0)
    game!.chase.step(sim,false)
    await settle()
    await step(20)
    for(const [i,[x,,z]] of way.slice(1).entries()) {
      let best=Infinity,stuck=0
      for(let k=1;;k++) {
        const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
        if(d<.35) break
        if(d<best-.02) { best=d; stuck=0 }
        if(++stuck>200) throw Error(name+' blocked at '+p.toArray()+' leg '+i)
        aim(Math.atan2(-dx,-dz))
        if(d<2.2) keys('KeyW')
        else keys('KeyW','ShiftLeft')
        await step()
        if(k%240===0) await capture(name)
      }
      keys()
      await step(12)
      if(name!=='tour'||i%6===0||i>22) await capture(name)
    }
  }
  const parts=[new Blob([JSON.stringify(frames)]),...await Promise.all(pictures)]
  return new Blob([new Uint32Array([parts.length,...parts.map(p=>p.size)]),...parts])
}

if(!await nodeOnline()) process.exit(3)
const dir=scratch+'/stroll'
mkdirSync(dir,{recursive:true})
const files=await bundle(process.cwd(),'index.html',join(dir,'bundle'))
const {folder,results}=await batch('Ulthar stroll',files,{width:1600,height:900,timeoutSeconds:400},[
  {do:'goto',path:'index.html'},
  {do:'wait',expression:'window.__READY__ === true',timeoutMs:60000},
  {do:'eval',expression:'window.requestAnimationFrame=()=>0;true'},
  {do:'key',action:'press',code:'Enter'},
  {do:'save',name:'stroll.bin',expression:text(travel,trips)},
])
const data=readFileSync(join(folder,'stroll.bin')), count=data.readUInt32LE()
let offset=(1+count)*4
for(let i=0;i<count;i++) {
  const bytes=data.subarray(offset,offset+=data.readUInt32LE(4+i*4))
  writeFileSync(join(dir,i?String(i).padStart(3,'0')+'.jpg':'log.json'),bytes)
}
const frames:{label:string;at:number[];calls:number;triangles:number}[]=JSON.parse(readFileSync(join(dir,'log.json'),'utf8'))
const worst=(key:'calls'|'triangles')=>frames.reduce((a,b)=>b[key]>a[key]?b:a)
console.log(dir,frames.length,'pictures. Most triangles',worst('triangles'),'most calls',worst('calls'))
assert.deepEqual(results.flatMap(r=>r.console??[]).filter(m=>['error','pageerror'].includes(m.type)),[])
assert.ok(worst('triangles').triangles<=2.5e6 && worst('calls').calls<=800,'over the limits of a place')
