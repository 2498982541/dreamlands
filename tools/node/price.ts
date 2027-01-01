// What a frame costs on the client's card, pass by pass, with the state of the card beside every number.
// node tools/node/price.ts <out> [--views skai,bridge,pnath:0] (a place and the number of its view) [--tiers high,ultra] [--size 2560x1440] [--hours 12.5] [--passes]
//   [--bundle dir] an earlier build instead of this worktree, [--try file.js] variants {name:(page)=>undo} compared in the same page
//   [--drift] a strip of frames of a moving camera beside each still
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { quality, type Quality, type Tier } from '../../src/core/quality.ts'
import { localToFrame } from '../../src/core/coordinates.ts'
import type { FrameId, Vec3 } from '../../src/core/frames.ts'
import { readSite } from '../bake/sites.ts'
import { bundle, scratch } from './bundle.ts'
import { batch, nodeOnline, text } from './remote.ts'

interface Spot { name:string; frame?:FrameId; feet?:[x:number,z:number,toX:number,toZ:number]; eye?:Vec3; target?:Vec3; fov?:number }
const walk=(name:string,...feet:[number,number,number,number]):Spot=>({name,feet})
async function view(name:string,id:string,n:number):Promise<Spot> {
  const site=await readSite(id), {eye,target,fov}=site.views[n]
  return {name,frame:site.frame,eye:localToFrame(site,eye),target:localToFrame(site,target),fov}
}
const farms=(await readSite('ulthar-farms')).origin
const spots=await Promise.all([
  walk('skai',-1300,3646,-1120,3696),
  walk('bridge',-1352,3338,-1376,3408),
  walk('farms',farms[0]-60,farms[2]+40,farms[0],farms[2]),
  view('street','ulthar',2),
  view('market','celephais',4),
  view('thran','thran',3),
  view('quarry','giant-quarry',0),
  view('golden','bronze-gate',0),
  walk('wood',-1010,3078,-1328,3280),
  walk('edge',-915,2982,-1010,3078),
  walk('leaf',-961,3037,-1023,3086),
  walk('skaitwo',-1230,4215,-1072,4336),
  walk('hatheg',-1830,3195,-2032,3024),
  walk('dylath',-1010,4395,-864,4512),
  walk('oukranos',-1480,2566,-1328,2576),
  walk('pass',-2440,2845,-2672,2736),
])

interface Task { spots:Spot[]; hours:number[]; tiers:[Tier,Quality][]; passes:boolean; drift:boolean; time:boolean; tries:string }
export interface Row {
  view:string; hour:number; tier:string; variant:string; wall:number; low:number; gpu:number; cpu:number; reference:[number,number]
  calls:number; triangles:number; memory:number; passes?:Record<string,[gpu:number,cpu:number]>
  load?:[name:string,triangles:number,calls:number][] // the heaviest things of the colour pass
}

async function visit(task:Task) {
  const {game,draw,events,graph,eye,scene,camera}=window.dreamlands as any
  const {sim,stream,terrain,chase}=game, {renderer,gpu}=graph, gl:WebGL2RenderingContext=renderer.getContext()
  const canvas=renderer.domElement as HTMLCanvasElement, timer=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  const tries:Record<string,(page:unknown)=>()=>void>=task.tries ? (0,eval)(`(${task.tries})`) : {}
  const channel=new MessageChannel()
  let woken=()=>{}
  channel.port1.onmessage=()=>woken()
  // Timer results arrive between tasks, and a hidden page throttles its other clocks.
  const breath=()=>new Promise<void>(go=>{ woken=go; channel.port2.postMessage(0) })
  const median=(v:number[])=>v.toSorted((a,b)=>a-b)[v.length>>1] ?? 0

  const open:{query:WebGLQuery;name:string;frame:number}[]=[]
  let current='', running=false, frame=0
  // Direct3D answers most of thirty short queries of one frame with zero. Each frame times one pass.
  let only:string|undefined
  const heard=new Set<string>()
  function mark(name:string) {
    if(name===current) return
    if(running) gl.endQuery(timer.TIME_ELAPSED_EXT)
    current=name
    if(name) heard.add(name)
    running=!!name && (only===undefined || name===only)
    if(!running) return
    const query=gl.createQuery()
    gl.beginQuery(timer.TIME_ELAPSED_EXT,query)
    open.push({query,name,frame})
  }
  async function results() {
    const frames=new Map<number,Record<string,number>>()
    while(open.length) {
      if(!gl.getQueryParameter(open[0].query,gl.QUERY_RESULT_AVAILABLE)) { await breath(); continue }
      const {query,name,frame}=open.shift()!, own=frames.get(frame) ?? {}
      own[name]=(own[name] ?? 0)+gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6
      frames.set(frame,own)
      gl.deleteQuery(query)
    }
    return [...frames.values()]
  }

  // The same arithmetic every time: its price is the clock of the card and nothing else.
  const program=gl.createProgram()
  for(const [type,source] of [[gl.VERTEX_SHADER,'void main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0.,1.);}'],
    [gl.FRAGMENT_SHADER,'precision highp float;out vec4 c;void main(){vec4 v=gl_FragCoord*.001;for(int i=0;i<220;i++)v=fract(v.wxyz*1.713+v.yzwx*v+.137);c=v;}']] as const) {
    const shader=gl.createShader(type)!
    gl.shaderSource(shader,'#version 300 es\n'+source)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
  }
  gl.linkProgram(program)
  const image=gl.createTexture(), target=gl.createFramebuffer(), nothing=gl.createVertexArray()
  // Three keeps its own account of the state, and its reset would undo the reversed depth. Leave everything as found.
  function borrow(use:()=>void) {
    const frame=gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), read=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), used=gl.getParameter(gl.CURRENT_PROGRAM)
    const array=gl.getParameter(gl.VERTEX_ARRAY_BINDING), texture=gl.getParameter(gl.TEXTURE_BINDING_2D), box=gl.getParameter(gl.VIEWPORT), mask=gl.getParameter(gl.COLOR_WRITEMASK)
    const caps=[gl.DEPTH_TEST,gl.BLEND,gl.CULL_FACE,gl.SCISSOR_TEST].filter(cap=>gl.isEnabled(cap))
    for(const cap of caps) gl.disable(cap)
    gl.colorMask(true,true,true,true)
    use()
    for(const cap of caps) gl.enable(cap)
    gl.colorMask(mask[0],mask[1],mask[2],mask[3])
    gl.viewport(box[0],box[1],box[2],box[3])
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.bindVertexArray(array)
    gl.useProgram(used)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,frame)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER,read)
  }
  borrow(()=>{
  gl.bindTexture(gl.TEXTURE_2D,image)
  gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,1024,1024)
  gl.bindFramebuffer(gl.FRAMEBUFFER,target)
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,image,0)
  })
  async function reference() {
    borrow(()=>{
      gl.bindFramebuffer(gl.FRAMEBUFFER,target)
      gl.useProgram(program)
      gl.bindVertexArray(nothing)
      gl.viewport(0,0,1024,1024)
      for(let i=0;i<9;i++) {
        frame++
        mark('reference')
        gl.drawArrays(gl.TRIANGLES,0,3)
        mark('')
      }
      gl.flush()
    })
    return median((await results()).map(r=>r.reference!))
  }

  const waited:string[]=[]
  let clock:any, pose:{eye:Vec3;target:Vec3;fov:number}|undefined, drift=0, ahead=0
  events.on('tick',(t:any)=>clock=t.clock)
  const advance=game.advance
  game.advance=(seconds:number)=>{
    advance(seconds)
    if(pose) {
      eye.set(...pose.eye)
      camera.fov=pose.fov
      camera.lookAt(pose.target[0]-eye.x+camera.position.x,pose.target[1]-eye.y+camera.position.y,pose.target[2]-eye.z+camera.position.z)
    } else camera.fov=62
    if(ahead) eye.addScaledVector(eye.clone().set(0,0,-1).applyQuaternion(camera.quaternion),ahead)
    if(drift) camera.rotateY(drift)
    return 0
  }
  // Only a turning camera pays for the temporal pass, and play is never still.
  const sway=()=>{ drift=drift===4e-5 ? -4e-5 : 4e-5 }
  let wanted=12
  function step() {
    clock.hours=24*9+wanted
    return draw(0)
  }
  async function settle() {
    const stop=performance.now()+24000
    for(let calm=0;calm<8 && performance.now()<stop;) {
      step()
      await breath()
      gpu.queue.drain()
      calm=stream.entries.some((e:any)=>e.stream.pending) || gpu.queue.pendingCount ? 0 : calm+1
    }
    if(performance.now()>=stop) waited.push(gpu.queue.pendingCount+' '+stream.entries.filter((e:any)=>e.stream.pending).map((e:any)=>e.site.id+':'+e.stream.state))
  }
  const real=renderer.renderBufferDirect, blit=gl.blitFramebuffer.bind(gl)
  let stage='', cpu:Record<string,number>={}, since=0
  const kinds=new WeakMap<object,string>()
  function kind(object:any) {
    let name=kinds.get(object)
    if(name) return name
    const roots:string[]=[]
    for(let o=object;o;o=o.parent) roots.push(o.name)
    name=roots.some(n=>n.startsWith('cover-turf')) ? 'turf' : roots.some(n=>n==='grove' || n.startsWith('cover-') || n.startsWith('foliage')) ? 'trees' :
      object.name.startsWith('clipmap') ? 'land' : ['ocean','brink','rivers','pools','oil'].includes(object.name) ? 'water' :
      stream.entries.some((e:any)=>roots.includes(e.site.id)) ? 'sites' : object.name==='' ? 'sky' : 'actors'
    kinds.set(object,name)
    return name
  }
  let load=new Map<string,[number,number]>()
  function owner(object:any) {
    for(let o=object;o;o=o.parent) if(stream.entries.some((e:any)=>e.site.id===o.name)) return o.name+'/'+(object.name || object.parent.name)
    return object.name
  }
  function passes(on:boolean) {
    graph.probe.mark=on ? (name:string)=>{
      const now=performance.now()
      if(stage) cpu[stage]=(cpu[stage] ?? 0)+now-since
      since=now
      stage=name
      mark(name)
    } : undefined
    renderer.renderBufferDirect=on ? (c:unknown,s:unknown,g:unknown,m:unknown,object:any,group:unknown)=>{
      if(stage==='visibility' || stage==='colour') mark(stage+' '+kind(object))
      const {calls,triangles}=renderer.info.render
      real(c,s,g,m,object,group)
      if(stage!=='colour') return
      const own=load.get(owner(object)) ?? [0,0]
      load.set(owner(object),[own[0]+renderer.info.render.triangles-triangles,own[1]+renderer.info.render.calls-calls])
    } : real
    gl.blitFramebuffer=on ? (...a)=>{ const before=current; mark('resolve'); blit(...a); mark(before) } : blit
  }
  async function run(frames:number,split:boolean) {
    const walls:number[]=[], cpus:number[]=[], found:Record<string,number>[]=[]
    let report:any
    if(split) passes(true)
    cpu={}
    for(let i=0;i<frames;) {
      let last=0
      // The graph waits for the frame before, so the interval is the slower of processor and card.
      for(let k=0;k<Math.min(12,frames);k++,i++) {
        sway()
        frame++
        if(!split) mark('frame')
        report=step()
        if(split) mark('')
        else mark('')
        if(split) { cpu[stage]+=performance.now()-since; stage='' }
        const now=performance.now()
        if(k>1) walls.push(now-last)
        last=now
        cpus.push(report.cpu.simulation+report.cpu.prepare+report.renderMs)
      }
      found.push(...await results())
    }
    if(split) passes(false)
    return {walls,cpus,found,report}
  }

  const blobs:Blob[]=[], rows:Row[]=[], names:string[]=[]
  const shoot=async(name:string)=>{ names.push(name); blobs.push(await new Promise<Blob>(done=>canvas.toBlob(b=>done(b!),'image/png'))) }
  draw(1/60)
  for(const [n,spot] of [task.spots[0],...task.spots].entries()) { // the first arrival only wakes the streams
    let x:number,z:number,u:number,v:number
    if(spot.feet) [x,z,u,v]=spot.feet
    else {
      const [a,,b]=spot.eye!, [c,,d]=spot.target!, l=Math.hypot(c-a,d-b)||1 // a view straight up or down
      ;[x,z,u,v]=[a-2*(c-a)/l,b-2*(d-b)/l,c,d]
    }
    sim.frame=spot.frame ?? 'surface'
    sim.velocity.set(0,0,0)
    sim.mode='walk'
    sim.journey=undefined // a view may stand where a passage begins, whose sky would hang over the next places
    pose=spot.eye && {eye:spot.eye,target:spot.target!,fov:spot.fov!}
    sim.position.set(x,spot.eye ? spot.eye[1]-1.7 : terrain.sample('surface',x,z).height,z)
    sim.yaw=sim.facing=Math.atan2(x-u,z-v)
    sim.pitch=-.06
    game.reset()
    await settle()
    if(!spot.eye) sim.position.y=terrain.sample('surface',x,z).height
    for(let i=0;i<150;i++) chase.step(sim,true)
    drift=4e-5
    if(!n) continue
    for(const [tier,level] of task.tiers) {
      graph.setSize(canvas.width,canvas.height,{...level,pixels:level.pixels ?? Infinity}) // JSON has no infinity
      if(graph.buffers.visibility.width<canvas.width*level.scale*.8) throw Error('Empty picture')
      for(const hour of task.hours) {
        wanted=hour
        await settle()
        const until=performance.now()+1500
        while(performance.now()<until) { step(); await breath() }
        if(task.time) {
          // Warm until the reference repeats itself.
          let clock=0
          for(let i=0;i<6;i++) {
            await run(24,false)
            const next=await reference(), steady=Math.abs(next/clock-1)<.02
            clock=next
            if(steady) break
          }
          const samples:Record<string,{walls:number[];cpus:number[];gpu:number[];refs:number[];report?:any;passes?:Row['passes'];load?:Row['load']}>={}
          for(let round=0;round<2;round++) for(const name of ['',...Object.keys(tries)]) {
            const undo=tries[name]?.({graph,game,scene,stream,renderer,gl,quality:level})
            await run(12,false)
            const own=samples[name] ??= {walls:[],cpus:[],gpu:[],refs:[]}
            own.refs.push(await reference())
            const {walls,cpus,found,report}=await run(36,false)
            own.refs.push(await reference())
            own.walls.push(...walls)
            own.cpus.push(...cpus)
            own.gpu.push(...found.map(f=>f.frame))
            own.report=report
            if(task.passes && round===1) {
              only=''
              heard.clear()
              load=new Map()
              await run(12,true)
              own.load=[...load].map(([name,[triangles,calls]])=>[name,triangles/12,calls/12] as [string,number,number]).sort((a,b)=>b[1]-a[1]).slice(0,40)
              own.passes=Object.fromEntries(Object.entries(cpu).map(([k,ms])=>[k,[0,ms/12]]))
              for(only of [...heard]) (own.passes[only] ??= [0,0])[0]=median((await run(6,true)).found.map(f=>f[only!]))
              only=undefined
            }
            if(round===1 && name) {
              await run(12,false)
              step() // the picture is gone after a pause
              await shoot([spot.name,hour,tier,name].join('-'))
            }
            undo?.()
          }
          for(const [name,s] of Object.entries(samples)) rows.push({view:spot.name,hour,tier,variant:name,wall:median(s.walls),low:s.walls.toSorted((a,b)=>b-a)[Math.ceil(s.walls.length*.01)],
            gpu:median(s.gpu),cpu:median(s.cpus),reference:[Math.min(...s.refs),Math.max(...s.refs)],calls:s.report.calls,triangles:s.report.triangles,
            memory:(Object.values(s.report.memory) as number[]).reduce((a,b)=>a+b,0),passes:s.passes,load:s.load})
        }
        drift=0
        for(let i=0;i<4;i++) step()
        await shoot([spot.name,hour,tier].join('-'))
        if(task.drift) {
          // Walk on and turn, slowly enough for the eye and off the pixel grid.
          for(let i=1;i<=24;i++) {
            drift=i*.0031
            ahead=i*.043
            step()
            if(i>=20) await shoot([spot.name,hour,tier,'drift',i].join('-'))
          }
          ahead=0
        }
        drift=4e-5
      }
    }
  }
  game.advance=advance
  const parts=[new Blob([JSON.stringify({rows,names,waited})]),...blobs]
  return new Blob([new Uint32Array([parts.length,...parts.map(p=>p.size)]),...parts])
}

const {values,positionals:[out]}=parseArgs({allowPositionals:true,options:{
  views:{type:'string'},tiers:{type:'string',default:'high,ultra'},size:{type:'string',default:'2560x1440'},hours:{type:'string',default:'12.5'},
  passes:{type:'boolean',default:false},drift:{type:'boolean',default:false},'no-time':{type:'boolean',default:false},bundle:{type:'string'},try:{type:'string'},
}})
if(!await nodeOnline(values['no-time'])) { console.error('render node offline'); process.exit(3) }
const [width,height]=values.size.split('x').map(Number)
const dir=values.bundle ?? join(scratch,'price'), list=join(dir,'files.json')
if(!values.bundle || !existsSync(list)) {
  const files=await bundle(process.cwd(),'index.html',dir)
  writeFileSync(list,JSON.stringify(files))
}
const wanted=values.views?.split(',') ?? spots.slice(0,8).map(s=>s.name)
const places=await Promise.all(wanted.filter(n=>n.includes(':')).map(n=>{ const [id,k]=n.split(':'); return view(id+'-'+k,id,Number(k)) }))
const task:Task={spots:[...spots.filter(s=>wanted.includes(s.name)),...places],hours:values.hours.split(',').map(Number),tiers:values.tiers.split(',').map(t=>[t as Tier,quality[t as Tier]]),
  passes:values.passes,drift:values.drift,time:!values['no-time'],tries:values.try ? readFileSync(values.try,'utf8') : ''}
// The time a job waits for the others to leave the card counts against its limit.
const {folder,results}=await batch('price',JSON.parse(readFileSync(list,'utf8')),{width,height,benchmark:task.time,anywhere:!task.time,timeoutSeconds:3000},[
  {do:'goto',path:'index.html?tier='+task.tiers[0][0]},
  {do:'wait',expression:'window.__READY__ === true || window.__ERROR__',timeoutMs:120000},
  {do:'eval',expression:'window.requestAnimationFrame=()=>0;true'},
  {do:'key',action:'press',code:'Enter'},
  // A step has a deadline of its own, so every place is one.
  ...task.spots.map(spot=>({do:'save',name:spot.name+'.bin',expression:text(visit,{...task,spots:[spot]})})),
])
const errors=results.flatMap(r=>r.console ?? []).filter(m=>['error','pageerror'].includes(m.type))
if(errors.length) { console.log('THE PICTURE IS BROKEN, the numbers are worth nothing\n',JSON.stringify(errors).slice(0,3000)); process.exitCode=1 }
mkdirSync(out,{recursive:true})
const rows:Row[]=[], waited:string[]=[]
for(const {name} of task.spots) {
  const data=readFileSync(join(folder,name+'.bin')), n=data.readUInt32LE()
  let at=4*(n+1), names:string[]=[]
  for(let i=0;i<n;i++) {
    const part=data.subarray(at,at+=data.readUInt32LE(4+4*i))
    if(i) { writeFileSync(join(out,names[i-1]+'.png'),part); continue }
    const found=JSON.parse(part.toString())
    names=found.names
    rows.push(...found.rows)
    waited.push(...found.waited.map((w:string)=>name+' '+w))
  }
}
writeFileSync(join(out,'rows.json'),JSON.stringify(rows,null,1))
const f=(v:number)=>v.toFixed(2).padStart(6)
for(const r of rows) {
  console.log(`${r.view}-${r.hour} ${r.tier} ${r.variant}`.padEnd(32),'interval',f(r.wall),'1%',f(r.low),'gpu',f(r.gpu),'cpu',f(r.cpu),'ref',f(r.reference[0]),f(r.reference[1]),r.calls,(r.triangles/1e6).toFixed(2)+'M',(r.memory/1e6).toFixed(0)+'MB')
  if(r.passes) console.log('   ',Object.entries(r.passes).map(([k,[gpu,cpu]])=>`${k} ${gpu.toFixed(2)}${cpu ? '/'+cpu.toFixed(2) : ''}`).join(' | '))
  if(r.load) console.log('   ',r.load.slice(0,14).map(([name,triangles,calls])=>`${name} ${(triangles/1e3).toFixed(0)}k in ${calls.toFixed(0)}`).join(' | '))
}
if(waited.length) console.log('still loading after 24 seconds:',waited)
