import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { DreamClock } from '../../src/core/clock.ts'
import { parseArgs } from 'node:util'
import type { Vec3 } from '../../src/core/frames.ts'
import { quality } from '../../src/core/quality.ts'
import { departure, itinerary } from './itinerary.ts'
import { bundle, scratch } from './bundle.ts'
import { batch, nodeOnline, text } from './remote.ts'

function traceGL(frame:number) {
  const gl=window.dreamlands.graph.renderer.getContext() as WebGL2RenderingContext
  let calls=0,presents=0
  for (const name in gl) {
    const call=Reflect.get(gl,name)
    if (typeof call!=='function' || name==='getError') continue
    Reflect.set(gl,name,(...args:unknown[])=>{
      const present=name==='readPixels' && args[2]===1 && args[3]===1
      const result=call.apply(gl,args)
      calls++
      // getError synchronises with the driver. Check every presentation and
      // pixel transfer, then replay a failing frame with every call checked.
      if (presents===frame || name==='readPixels' || name==='getBufferSubData') {
        const error=gl.getError()
        if (error) {
          const {sim}=window.dreamlands.game!
          throw Error(`GL 0x${error.toString(16)} frame ${presents} at ${name}(${args.map(a=>String(a).slice(0,48))}) #${calls} ${sim.frame} ${sim.position.toArray()}`)
        }
      }
      if (present) presents++
      return result
    })
  }
  return true
}

// Keep the page's own input, camera, contact, clock and streaming. Step at
// 60 Hz but draw checkpoints since the trip lasts nearly an hour.
async function travel(w:ReturnType<typeof itinerary> & {metrics:boolean}) {
  const {game,draw,events,graph,state,ui,eye}=window.dreamlands
  const {sim,stream}=game!, p=sim.position
  const canvas=graph.renderer.domElement
  const held=new Set<string>(), pictures:Promise<Blob>[]=[], frames:object[]=[], log:string[]=[]
  const saves:Record<string,string>={}
  const stalls:object[]=[]
  const queue=graph.gpu.queue, drain=queue.drain.bind(queue)
  let heap=0,draws=0,uploadMs=0,maxUploadMs=0
  queue.drain=()=>{
    const start=performance.now()
    const bytes=drain()
    uploadMs=performance.now()-start
    maxUploadMs=Math.max(maxUploadMs,uploadMs)
    return bytes
  }
  function render() {
    const start=performance.now()
    const report=draw(0)
    const ms=performance.now()-start
    if (ms>25) stalls.push({label,ms,uploaded:report.uploaded,pending:queue.pendingCount,uploadMs,cpu:report.cpu,renderMs:report.renderMs})
    draws++
    return report
  }
  function checkpoint(name:string) {
    window.dispatchEvent(new PageTransitionEvent('pagehide'))
    saves[name]=localStorage.getItem('dreamlands')!
  }
  let clock:DreamClock, ticks=0, label=w.labels[0]
  events.on('tick',t=>clock=t.clock)
  events.on('event',e=>log.push(Math.round(sim.time)+' '+e.site+' '+e.name))
  function check(ok:unknown,why:string) {
    if(!ok) throw Error([label,why,sim.mode,sim.frame,p.toArray(),sim.time].join(' '))
  }
  function keys(...wanted:string[]) {
    for(const code of held) if(!wanted.includes(code)) {
      window.dispatchEvent(new KeyboardEvent('keyup',{code}))
      held.delete(code)
    }
    for(const code of wanted) if(!held.has(code)) {
      window.dispatchEvent(new KeyboardEvent('keydown',{code}))
      held.add(code)
    }
  }
  function aim(yaw:number,pitch=0) {
    const d=yaw-sim.yaw
    canvas.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,
      movementX:Math.round(-Math.atan2(Math.sin(d),Math.cos(d))/.003),movementY:Math.round((sim.pitch-pitch)/.003)}))
  }
  async function settle() {
    do {
      render()
      await new Promise(resolve=>setTimeout(resolve,0))
      graph.gpu.queue.drain()
    } while(stream.entries.some(e=>e.stream.pending))
  }
  async function capture() {
    await settle()
    const {calls,triangles,memory}=render()
    heap=Math.max(heap,(performance as Performance & {memory:{usedJSHeapSize:number}}).memory.usedJSHeapSize)
    if (label==='city-1' && p.y>6 && p.y<22) checkpoint('steps')
    if (label==='city-7') checkpoint('temple')
    if (label==='Serannian' && p.y>8003) checkpoint('terrace')
    if (label==='ascent' && sim.journey?.deck?.focus===1 && sim.journey.progress<.5) checkpoint('deck')
    if (label==='onyx' && sim.vehicle?.kind==='yak') checkpoint('saddle')
    if (label==='sentinels' && sim.vehicle?.kind==='shantak') checkpoint('wings')
    frames.push({label,frame:sim.frame,vehicle:sim.vehicle?.id,t:ticks/60,p:p.toArray(),eye:eye.toArray(),mode:sim.mode,hour:clock.hour,calls,triangles,memory:{...memory}})
    // Hundreds of 1440p JPEGs can outlive the render job and perturb its timing.
    if (!w.metrics) pictures.push(new Promise(done=>canvas.toBlob(b=>done(b!),'image/jpeg',.81)))
    await new Promise(resolve=>setTimeout(resolve,0))
  }
  async function step(n=1) {
    for(let i=0;i<n;i++) {
      // The game holds the traveller until the ground is there, and only drawing brings it.
      while(!game!.advance(1/60)) await settle()
      ticks++
      if(ticks%5===0) {
        clock.step(5/60)
        events.emit('tick',{seconds:5/60,clock})
      }
      if(ticks%300===0 || sim.authority==='waiting') await capture()
      check(sim.mode!=='waking'||label==='wake','unexpected wake')
    }
  }
  async function go([x,,z]:Vec3) {
    let best=Infinity, stuck=0
    for(;;) {
      const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
      if(d<.18) break
      check(stuck++<200,'blocked going to '+[x,z])
      if(d<best-.025) { best=d; stuck=0 }
      aim(Math.atan2(-dx,-dz),-.08)
      const speed=Math.hypot(sim.velocity.x,sim.velocity.z)
      if(d<speed*speed/32+.06) keys()
      else if(d<2) keys('KeyW')
      else keys('KeyW','ShiftLeft')
      await step()
    }
    keys()
    await step(26)
  }
  async function act(mode:string) {
    keys('KeyF')
    await step(55)
    keys()
    check(sim.mode===mode,'expected '+mode)
    await capture()
  }
  async function sail(id:string) {
    const start=ticks
    do {
      keys('KeyH')
      await step()
      keys()
      check(ticks-start<24,'no route')
    } while(ui!.input.choice?.id!==id)
    keys('Enter')
    await step()
    keys()
    check(sim.harbour===id,'order not taken')
    for(let i=0;sim.harbour && !sim.snapshot().course;i++) {
      check(i<850,'planning stalled')
      await new Promise(done=>setTimeout(done,10))
    }
    while(sim.harbour) {
      check(ticks-start<36000,'sail stalled')
      aim(sim.facing-.79)
      await step()
    }
    await step(60)
    await capture()
  }
  async function voyage(back:boolean) {
    label=back?'descent':'ascent'
    if(!back) {
      keys('KeyH')
      await step()
      check(ui!.input.choice?.id==='serannian','missing sky passage')
    }
    keys('KeyF')
    await step()
    keys()
    check(sim.journey?.deck,'no passage')
    const start=ticks
    while(sim.journey) {
      const t=ticks-start
      check(t<16000,'ship stalled')
      if(!back) {
        if(t===3120) keys('KeyW')
        if(t===3200) keys('KeyS')
        if(t===3280) keys()
        if(t===3630) keys('KeyA')
        if(t===3672) keys()
        if(t===5850) keys('KeyD')
        if(t===5892) keys()
        if(t>3300) aim(sim.facing+(t>3750&&t<5700?1.62:0),t>3750&&t<5700?-.35:0)
      }
      await step()
    }
    await step(60)
    await capture()
  }
  async function fly(x:number,y:number,z:number) {
    const start=ticks
    while(Math.hypot(x-p.x,y-p.y,z-p.z)>34) {
      const dx=x-p.x,dz=z-p.z
      check(ticks-start<9000,'flight stalled')
      aim(Math.atan2(-dx,-dz),Math.atan2(y-p.y,Math.hypot(dx,dz)))
      keys('KeyW')
      await step()
    }
  }
  async function land([x,y,z]:Vec3) {
    keys()
    await step(110)
    for(let i=0;;i++) {
      const dx=x-p.x,dy=y-p.y,dz=z-p.z
      const d=Math.hypot(dx,dy,dz)
      if (d<.18 && sim.speed<1) break
      check(i<900,'missed the landing')
      aim(Math.atan2(-dx,-dz),Math.atan2(dy,Math.hypot(dx,dz)))
      // At full speed the shantak needs 44 metres to stop.
      if (d<sim.velocity.lengthSq()/68) keys()
      else keys('KeyW')
      await step()
    }
    keys()
    check(Math.abs(p.y-y)<.01 && sim.mode==='flying','landing')
    await capture()
  }
  async function through([x,,z]:Vec3) {
    for(let k=0;Math.hypot(x-p.x,z-p.z)>1.4;k++) {
      check(k<400,'way blocked to '+[x,z])
      aim(Math.atan2(p.x-x,p.z-z),-.08)
      keys('KeyW','ShiftLeft')
      await step()
    }
  }
  async function passage(id:string) {
    keys('KeyF')
    await step()
    keys()
    check(sim.journey?.route.id===id,'no passage on '+id)
    const start=ticks
    while(sim.journey) {
      check(ticks-start<16000,'stalled on '+id)
      await step()
    }
    await step(30)
    await capture()
  }

  const legs:Record<string,()=>Promise<void>>={
    async Gate() {
      await through([0,0,314])
      for(const [x,y,z] of w.down) {
        await through(sim.frame==='surface'?[x+w.offset[0],y,z+w.offset[2]]:[x,y,z])
        if(z===w.seam) while(sim.frame==='threshold') await step()
      }
      check(sim.frame==='surface','Wood')
    },
    async Wood() {
      for(const q of w.trail) await through(q)
      for(const q of w.wood) await go(q)
      await go(sim.world.find('ulthar'))
    },
    ulthar:capture,
    async Skai() {
      for(const q of w.skai) await go(q)
      await go(sim.world.find('dylath-leen'))
    },
    async 'dylath-leen'() {
      await capture()
      await go(w.pier)
      await act('aboard')
    },
    async celephais() {
      await sail('celephais')
      await act('walk')
      for(const q of w.ashore) await go(q)
    },
    ...Object.fromEntries(w.town.map((q,i)=>['city-'+i,async()=>{
      await go(q)
      await capture()
      if(i===w.town.length-1) {
        await go(w.wharf)
        await act('aboard')
      }
    }])),
    ascent:()=>voyage(false),
    async Serannian() {
      // Off the helm on the foredeck, then aft along the starboard aisle, clear of the mast, to the gangway.
      if(sim.mode==='aboard') await act('walk')
      const [x,y,z]=w.gangway
      await go([x+1.3,y,p.z])
      await go([x+1.3,y,z])
      await go([x+.65,y,z])
      for(const q of w.stairs) await go(q)
    },
    descent:()=>voyage(true),
    async inganok() {
      await sail('inganok')
      await act('walk')
      await go(w.north)
      await go(sim.vehicles.find(v=>v.kind==='yak'&&v.home==='inganok')!.position.toArray())
      await act('mounted')
      await go(sim.world.find('inganok'))
    },
    async onyx() {
      await go(w.ledge[0])
      keys('KeyW','ShiftLeft')
      for(let i=0;i<w.ledge.length;i++) {
        const [x,,z]=w.ledge[i]
        for(let k=0;Math.hypot(x-p.x,z-p.z)>(sim.vehicle?6:1.9);k++) {
          check(k<300,'ledge '+i)
          aim(Math.atan2(p.x-x,p.z-z),i<626?.26:-.08)
          await step()
        }
      }
      check(log.some(s=>s.endsWith(' bolt')),'no bolt')
    },
    async desert() {
      await go(sim.world.find('rock-desert'))
      for (const q of w.desert) await go(q)
      await act('flying')
    },
    async sentinels() {
      await fly(-240,2070,-7440)
      await fly(-240,2460,-8180)
      keys()
      aim(Math.PI,-.59)
      await step(105)
      await capture()
    },
    async Kadath() {
      for(const q of w.castle) await fly(...q)
      await capture()
      await land(w.forecourt)
      await act('walk')
      for(const q of w.halls) {
        await go(q)
        await capture()
      }
      // The visitor stands still until he has come, spoken and given.
      for(let k=0;!log.some(s=>s.endsWith(' gift'));k++) {
        check(k<200,'nobody came')
        aim(0,0)
        await step(60)
      }
      await capture()
      for(const q of w.sill) {
        await go(q)
        await capture()
      }
      await act('flying')
    },
    async night() {
      await fly(2800,5400,-13880)
      await fly(2800,5110,-11500)
      await land(sim.world.routes.find(r=>r.id==='kadath')!.segments[0].entry.position)
    },
    async void() {
      await passage('kadath')
      check(sim.frame==='void' && sim.mode==='flying','void arrival')
    },
    async leap() {
      await passage('leap')
      const [x,y,z]=w.terrace
      check(sim.frame==='sunset' && sim.mode==='walk' && Math.hypot(p.x-x,p.y-y,p.z-z)<.1,'terrace arrival')
    },
    async terrace() {
      for(const yaw of [-1.2,0,1.2,Math.PI,0]) {
        aim(yaw,-.26)
        await step(60)
        await capture()
      }
    },
    async wake() {
      keys('KeyR')
      await step(60)
      // The night holds until the gate has streamed in. That takes drawn frames.
      for(let k=0;sim.mode==='waking';k++) {
        check(k<185,'gate not ready')
        await settle()
        await step()
      }
      await step(20)
      check(sim.frame==='threshold'&&sim.mode==='walk','wake failed')
    },
  }
  check(ui!.playing,'title')
  await capture()
  for(const name of w.labels) {
    label=name
    await legs[name]()
  }
  keys()
  await capture()
  const info=new Blob([JSON.stringify({frames,log,stalls,draws,heap,maxUploadMs,peak:queue.peak,visited:[...state.visited],heard:[...state.heard],saves})])
  const parts=[info,...await Promise.all(pictures)]
  return new Blob([new Uint32Array([parts.length,...parts.map(p=>p.size)]),...parts])
}

const {values,positionals}=parseArgs({allowPositionals:true,options:{
  tier:{type:'string',default:'high'},metrics:{type:'boolean'},from:{type:'string'},to:{type:'string'},size:{type:'string',default:'640x360'},out:{type:'string'},
}})
assert.ok(!positionals.length || positionals[0]==='gl','Unexpected argument '+positionals[0])
assert.ok(Object.hasOwn(quality,values.tier),'Unknown tier '+values.tier)
const waypoints=itinerary(values.from,values.to)
const first=waypoints.labels[0],last=waypoints.labels.at(-1)!
assert.match(values.size,/^[1-9]\d*x[1-9]\d*$/)
const [width,height]=values.size.split('x').map(Number)
const name=values.from || values.to ? 'journey-'+first+'-'+last : 'journey'
const dir=values.out ?? join(scratch,name)
if(!await nodeOnline()) process.exit(3)
mkdirSync(dir,{recursive:true})
const files=await bundle(process.cwd(),'index.html',join(scratch,'journey-bundle-'+values.tier))
if(first!=='Gate') {
  const {source}=files.find(f=>f.path==='index.html')!
  const html=readFileSync(source,'utf8')
  writeFileSync(source,html.replace('<head>',`<head><script>localStorage.setItem('dreamlands',${JSON.stringify(departure(first))})</script>`))
}
const {folder,results}=await batch('Journey '+first+' to '+last,files,{width,height,benchmark:values.metrics,timeoutSeconds:1200},[
  {do:'goto',path:'index.html?tier='+values.tier},
  {do:'wait',expression:'window.__READY__ === true',timeoutMs:60000},
  {do:'shot',name:'title.png'},
  {do:'eval',expression:'window.requestAnimationFrame=()=>0;true'},
  ...positionals[0]==='gl' ? [{do:'eval',expression:text(traceGL,Number(positionals[1]??0))}] : [],
  {do:'key',action:'press',code:'Enter'},
  {do:'save',name:'journey.bin',expression:text(travel,{...waypoints,metrics:values.metrics})},
])
const messages=results.flatMap(r=>r.console??[])
if(positionals[0]==='gl') {
  const counts=new Map<string,number>()
  for(const {text} of messages) counts.set(text,(counts.get(text)??0)+1)
  console.log('WebGL messages',Array.from(counts).slice(0,5))
}
const errors=messages.filter(m=>['error','pageerror'].includes(m.type) || /READ-usage|too many errors|GL_INVALID/.test(m.text))
console.log(errors.slice(0,5))
const data=readFileSync(join(folder,'journey.bin'))
const count=data.readUInt32LE()
let offset=(1+count)*4
for(let i=0;i<count;i++) {
  const bytes=data.subarray(offset,offset+=data.readUInt32LE(4+i*4))
  writeFileSync(join(dir,i?String(i).padStart(4,'0')+'.jpg':'log.json'),bytes)
}
writeFileSync(join(dir,'title.png'),readFileSync(join(folder,'title.png')))
const {frames,log,visited,heard,peak,heap,draws,stalls,maxUploadMs}=JSON.parse(readFileSync(join(dir,'log.json'),'utf8'))
console.log(dir,frames.length,frames[0],frames.at(-1),visited,log.slice(-20))
console.log('Heard',heard,{tier:values.tier,peak,heap,draws,maxUploadMs,over25ms:stalls.length})
assert.deepEqual(errors,[])

