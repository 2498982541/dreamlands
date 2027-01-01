import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { DreamClock } from '../../../src/core/clock.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { stableId } from '../../../src/core/random.ts'
import { newGame } from '../../../src/core/save.ts'
import { site as city, wharf } from '../../../src/regions/sarkomand/site.ts'
import { site as rock } from '../../../src/regions/nameless-rock/site.ts'
import { bundle, scratch } from '../../node/bundle.ts'
import { batch, nodeOnline, text } from '../../node/remote.ts'

const entries=[
  {id:'harbour',site:city,start:[-7+129*Math.sin(wharf),-11.76,129*Math.cos(wharf)]},
  {id:'galley',site:rock,start:[4,0,312]},
  {id:'rock',site:rock,start:[0,1.33,60]},
  {id:'court',site:city,start:[-72,6.2,0]},
] as const

type Walk={id:string,base:readonly number[]}

async function walk({id,base}:Walk){
  const {game,ui,draw,events,graph,eye}=window.dreamlands
  const {sim,stream}=game!,p=sim.position
  const [x,,z]=base
  const gl=graph.renderer.getContext(),pixel=new Uint8Array(4)
  const out=document.createElement('canvas')
  out.width=1920
  out.height=1080
  const canvas=out.getContext('2d')!
  const pictures:Promise<Blob>[]=[],names:string[]=[],notes:string[]=[]
  const frames:object[]=[]
  let clock:DreamClock
  function check(ok:unknown,message:string) {
    if(!ok) throw Error(id+' '+message+' at '+[p.x-x,p.y-base[1],p.z-z]+' after '+names.at(-1))
  }
  check(ui!.playing,'title')
  check(gl.drawingBufferWidth===2560 && gl.drawingBufferHeight===1440 && graph.buffers.colour.samples===4,'resolution')
  events.on('tick',t=>clock=t.clock)
  events.on('event',e=>notes.push(e.site+'/'+e.name))
  let maxUpload=0,peakCalls=0,peakTriangles=0,peakMemory=0
  function render(){
    const result=draw(0)
    const {uploaded,calls,triangles,memory}=result
    maxUpload=Math.max(maxUpload,uploaded)
    peakCalls=Math.max(calls,peakCalls)
    peakTriangles=Math.max(triangles,peakTriangles)
    peakMemory=Math.max(peakMemory,memory.geometry+memory.textures+memory.targets)
    return result
  }
  const later=()=>new Promise(resolve=>setTimeout(resolve,0))
  async function settle() {
    do {
      render()
      await later()
    } while(stream.entries.some(e=>e.stream.pending))
  }
  await settle()
  function key(code:string,on:boolean) {
    window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{code}))
  }
  async function step(n:number){
    for(let i=0;i<n;i++){
      if(sim.authority==='waiting') await settle()
      while(!game!.advance(1/60)) await settle()
      clock.step(1/60)
      events.emit('tick',{seconds:1/60,clock})
      check(sim.mode!=='waking','woke')
    }
  }
  async function go(u:number,v:number) {
    let best=Infinity,held=0
    for(;;) {
      const dx=x+u-p.x,dz=z+v-p.z,d=Math.hypot(dx,dz)
      if(d<.17) break
      if(d<best-.025){best=d;held=0}
      check(++held<140,'blocked going to '+[u,v])
      sim.yaw=Math.atan2(-dx,-dz)
      const speed=Math.hypot(sim.velocity.x,sim.velocity.z)
      key('ShiftLeft',d>2)
      key('KeyW',d>speed*speed/32+.06)
      await step(1)
    }
    key('KeyW',false)
    key('ShiftLeft',false)
    await step(20)
  }
  async function picture(name:string,u:number,v:number,angle:number,hour:number) {
    sim.yaw=Math.atan2(p.x-x-u,p.z-z-v)-(id==='galley'?.79:0)
    sim.pitch=angle
    clock.hours=hour
    await step(23)
    await settle()
    const times=[]
    const warm=30
    for(let i=0;i<warm;i++){
      render()
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      await later()
    }
    for(let i=0;i<70;i++){
      const t=performance.now()
      render()
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      times.push(performance.now()-t)
    }
    const {triangles,calls,memory,uploaded}=render()
    const mb=(memory.geometry+memory.textures+memory.targets)/1e6
    const median=times.sort((a,b)=>a-b)[35]
    frames.push({name,triangles,calls,mb,uploaded,median,hour,foot:p.toArray(),eye:eye.toArray()})
    names.push(name)
    canvas.drawImage(graph.renderer.domElement,0,0,1920,1080)
    pictures.push(new Promise(done=>out.toBlob(b=>done(b!),'image/jpeg',.95)))
    await later()
  }
  await step(53)
  if(id==='harbour') {
    await picture('01-quay',-7,0,.28,18)
    await go(-66.8,69.91)
    await picture('02-sphinx',-7,0,.39,10)
    await go(-45.99,45.55)
    await picture('03-wharf',-2,0,.04,23)
    await go(-18.72,13.66)
    await picture('04-arrival',4,1,.135,23)
  } else if(id==='galley') {
    await picture('05-headlands',58,0,.02,9)
    for(const [target,hour,name] of [[209,18,'06-strait'],[151,23,'07-howling'],[108,10,'08-town']] as const) {
      sim.yaw=0
      key('KeyW',true)
      for(let i=0;p.z-z>target;i++) {
        check(i<200,'strait')
        await step(3)
      }
      key('KeyW',false)
      await step(172)
      check(p.z-z>73,'grounded')
      await picture(name,name==='08-town'?-35:27,0,.026,hour)
    }
  } else if(id==='rock'){
    await picture('09-harbour',-28,11,.23,15)
    await go(32,59)
    await picture('10-cut',33,5,.31,10)
    await go(32,32)
    await picture('11-blind',-8,21,.215,18)
    await go(49,32)
    await go(49,4)
    await picture('12-terrace',19,4,.24,22)
    await go(0,4)
    await picture('13-town',1,-34,.16,14)
    await go(0,-17)
    await picture('14-tunnel',0,-54,.17,14)
    await go(0,-52)
    await picture('15-vault',4,-88,.046,13)
    await go(10,-58)
    await go(11,-68)
    await picture('16-pit',-5,-76,-.19,13)
    await go(10,-76)
    await go(4,-82)
    await picture('17-bronze',-3,-86,.49,13)
    await go(0,-84)
    await go(0,-81)
    await picture('18-behind',0,-48,.19,23)
  } else {
    await go(-62,0)
    await picture('19-gate',-87,0,.47,13)
    await picture('20-avenue',3,0,.042,23)
    await go(-48,0)
    await picture('21-plaza',-2,0,.013,23)
    await go(-21,0)
    await picture('22-lions',4,0,.157,23)
    await go(-18,-8)
    await go(-14,-8)
    await picture('23-slide',4,2.4,.163,18)
    await go(-18,-8)
    await go(-20,0)
    for(let i=-10;i<=4;i++) await go(-7+14*Math.sin(i*Math.PI/20),14*Math.cos(i*Math.PI/20))
    await go(2,5)
    await go(1,1)
    await picture('24-mockery',5,6.4,.422,10)
    await go(0,0)
    await picture('25-well',-6,-2,-.59,20)
    await picture('26-guardians',6,0,.481,12)
    key('KeyF',true)
    await step(1)
    key('KeyF',false)
    check(sim.journey?.route.id==='sarkomand','stair')
    for(const [distance,look,angle,name] of [[26,.52,.055,'27-spiral'],[290.32,1.57,1.294,'28-coin'],
      [710,.41,.106,'29-nitre']] as const){
      key('KeyW',true)
      key('ShiftLeft',true)
      for(let i=0;sim.journey!.distance<distance;i++){
        check(i<1000,'descent')
        await step(6)
      }
      key('KeyW',false)
      key('ShiftLeft',false)
      await step(40)
      const a=sim.journey!.heading+look
      await picture(name,p.x-x-8*Math.sin(a),p.z-z-8*Math.cos(a),angle,19)
    }
    key('KeyW',true)
    key('ShiftLeft',true)
    for(let i=0;sim.journey;i++) {
      check(i<1500,'outlet')
      await step(3)
    }
    key('KeyW',false)
    key('ShiftLeft',false)
    check(sim.frame==='underworld','join')
    const [u,,v]=sim.world.find('sarkomand-stair')
    await picture('30-outlet',u-x,v-z-38,.08,19)
    await go(u-x,v-z-29)
    await picture('31-abyss',u-x-1,v-z,.32,19)
  }
  const info=new Blob([JSON.stringify({frames,notes,maxUpload,peakCalls,peakTriangles,peakMemory})])
  const parts=[info,...await Promise.all(pictures)]
  return new Blob([new Uint32Array([parts.length,...parts.map(p=>p.size)]),...parts])
}

const views=[
  [city,0,'32-double-colonnade'],[city,1,'33-sneer'],[city,3,'34-court'],
  [rock,0,'35-throat'],[rock,6,'36-chamber'],
] as const

function view(id:number){
  const {graph,draw}=window.dreamlands
  const {renderer,buffers}=graph
  const report=draw(0)
  const gl=renderer.getContext() as WebGL2RenderingContext
  const target=renderer.getRenderTarget()
  const {width,height}=buffers.visibility
  renderer.setRenderTarget(buffers.visibility)
  const ids=new Uint32Array(width*height*4)
  gl.readBuffer(gl.COLOR_ATTACHMENT0)
  gl.readPixels(0,0,width,height,gl.RGBA_INTEGER,gl.UNSIGNED_INT,ids)
  renderer.setRenderTarget(target)
  let count=0
  for(let i=0;i<ids.length;i+=4) if(ids[i]===id) count++
  return {share:count/(width*height),calls:report.calls,triangles:report.triangles}
}

async function jpeg(){
  const {graph,draw}=window.dreamlands
  const out=document.createElement('canvas')
  out.width=1920
  out.height=1080
  draw(0)
  out.getContext('2d')!.drawImage(graph.renderer.domElement,0,0,1920,1080)
  return new Promise<Blob>(done=>out.toBlob(b=>done(b!),'image/jpeg',.95))
}

if(!await nodeOnline()) process.exit(3)
const dir=process.argv[2]??join(scratch,'sarkomand')
mkdirSync(dir,{recursive:true})
const files=await bundle(process.cwd(),'index.html',join(scratch,'sarkomand-bundle'))
const saves=entries.map(({id,site,start})=>{
  const state=newGame('surface',{position:localToFrame(site,start),forward:[0,0,-1],up:[0,1,0]})
  if(id==='galley'){
    const vehicle='sarkomand/aboard'
    state.travel={mode:'aboard',yaw:0,pitch:0,facing:0,vehicle,harbour:'',
      fleet:[{id:vehicle,frame:'surface',position:state.pose.position,yaw:0}]}
  }
  state.settings.hints=false
  state.settings.narration.automatic=false
  return JSON.stringify(state,(_,v)=>v instanceof Set ? [...v] : v)
})
const html=files.find(f=>f.path==='index.html')!.source
writeFileSync(html,readFileSync(html,'utf8').replace('<head>',
  `<head><script>localStorage.setItem('dreamlands',${JSON.stringify(saves)}[location.search.slice(1)])</script>`))
const steps=entries.flatMap(({id,site},i)=>[
  {do:'goto',path:'index.html?'+i},
  {do:'wait',expression:'window.__READY__ === true',timeoutMs:60000},
  {do:'eval',expression:'window.requestAnimationFrame=()=>0;true'},
  {do:'key',action:'press',code:'Enter'},
  {do:'save',name:id+'.bin',expression:text(walk,{id,base:site.origin})},
])
const portraits=views.flatMap(([site,i,name])=>{
  const id=stableId(site.id+'/'+site.views[i].reveal?.target)
  return [
    {do:'goto',path:'index.html?shot='+site.id+'&view='+i+'&w=2560&h=1440'},
    {do:'wait',expression:'window.__READY__ === true',timeoutMs:60000},
    {do:'eval',expression:text(view,id)},
    {do:'save',name:name+'.jpg',expression:text(jpeg)},
  ]
})
const {folder,results}=await batch('Sarkomand / stair and strait',files,
  {width:2560,height:1440,benchmark:true,timeoutSeconds:1200},[...steps,...portraits])
const errors:unknown[]=results.flatMap(r=>r.console??[]).filter(m=>['error','pageerror'].includes(m.type))
for(const {id} of entries){
  const data=readFileSync(join(folder,id+'.bin'))
  let offset=4*(1+data.readUInt32LE(0))
  function part(i:number) {return data.subarray(offset,offset+=data.readUInt32LE(4+i*4))}
  const log=part(0)
  writeFileSync(join(dir,id+'.json'),log)
  const {frames,notes,maxUpload,peakCalls,peakTriangles,peakMemory}=JSON.parse(log.toString())
  console.log(id,'peaks',peakCalls,peakTriangles,maxUpload,peakMemory,[...new Set(notes)])
  if(peakCalls>800 || peakTriangles>2500000 || maxUpload>2000000 || peakMemory>1400000000)
    errors.push({id,peakCalls,peakTriangles,maxUpload,peakMemory})
  if(id==='rock' && !(notes.includes('nameless-rock/howling') &&
    notes.indexOf('nameless-rock/footfall')>=0 && notes.indexOf('nameless-rock/pursuit')>notes.indexOf('nameless-rock/footfall')))
    errors.push(notes)
  for(const [k,f] of frames.entries()){
    writeFileSync(join(dir,f.name+'.jpg'),part(k+1))
    console.log(f.name,f.calls,f.triangles,Math.round(f.mb)+' MB',f.median)
    if(f.median>12) errors.push(f)
  }
}
for(const [k,[site,i,name]] of views.entries()){
  const file=name+'.jpg'
  writeFileSync(join(dir,file),readFileSync(join(folder,file)))
  const f=results[steps.length+4*k+2].value
  const reveal=site.views[i].reveal
  console.log(name,f)
  if(f.calls>800 || f.triangles>2500000 || reveal && f.share<reveal.minShare) errors.push({name,...f})
}
assert.deepEqual(errors,[])
