import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { DreamClock } from '../../../src/core/clock.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { newGame } from '../../../src/core/save.ts'
import { site as leng, shelf } from '../../../src/regions/leng/site.ts'
import { site as monastery } from '../../../src/regions/monastery/site.ts'
import { site as valley } from '../../../src/regions/valley-spiders/site.ts'
import { cell, ways } from '../../../src/regions/monastery/plan.ts'
import { bundle, scratch } from '../../node/bundle.ts'
import { batch, nodeOnline, text } from '../../node/remote.ts'

const entries=[
  {site:leng,start:[42,shelf(42,29)+.1,29]},
  {site:valley,start:[6,.13,48]},
  {site:monastery,start:[48,-.57,-79]},
  {site:monastery,start:[-9,.1,7.6]},
] as const

type Walk={id:string,base:readonly number[],maze:readonly (readonly number[])[]}

async function walk({id,base,maze}:Walk){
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
  let maxUpload=0
  function render(){
    const result=draw(0)
    const {uploaded,calls,triangles,memory}=result
    maxUpload=Math.max(maxUpload,uploaded)
    check(calls<=800 && triangles<=2500000 && uploaded<=2000000 &&
      memory.geometry+memory.textures+memory.targets<=1400000000,'frame over limit '+[calls,triangles,uploaded])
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
    sim.yaw=Math.atan2(p.x-x-u,p.z-z-v)
    sim.pitch=angle
    clock.hours=hour
    await step(23)
    await settle()
    const times=[]
    const warm=40
    for(let i=0;i<warm;i++){
      render()
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      await later()
    }
    for(let i=0;i<90;i++){
      const t=performance.now()
      render()
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      times.push(performance.now()-t)
    }
    const {triangles,calls,memory,uploaded}=render()
    const mb=(memory.geometry+memory.textures+memory.targets)/1e6
    const median=times.sort((a,b)=>a-b)[45]
    frames.push({name,triangles,calls,mb,uploaded,median,hour,foot:p.toArray(),eye:eye.toArray()})
    names.push(name)
    canvas.drawImage(graph.renderer.domElement,0,0,1920,1080)
    pictures.push(new Promise(done=>out.toBlob(b=>done(b!),'image/jpeg',.95)))
    await later()
  }
  async function ride(name:string,shot:string){
    key('KeyF',true)
    await step(1)
    key('KeyF',false)
    check(sim.journey?.route.id===name,'route not taken '+name)
    while(sim.journey){
      if(sim.authority==='waiting') await settle()
      await step(10)
      if(sim.journey && sim.journey.distance>53 && !names.includes(shot))
        await picture(shot,16,80,-.05,12)
    }
    check(notes.includes(name+'/arrival'),'arrival')
  }
  await step(53)
  if(id==='leng') {
    await picture('plateau',-10,0,.063,10)
    await go(24,16)
    await picture('hovels',-6,-5,.016,18)
    await go(17.76,14.57)
    await go(10,12.27)
    await picture('lane',-10,15,.057,23)
    await go(4,3)
    await go(4,-6)
    await picture('dance',6,-19,-.045,18)
    await go(2,-11)
    await picture('stopped',-3,-19,.014,23)
    await go(1,-14)
    await picture('horns',3,-19,.036,10)
    await go(-9,-9)
    await go(-18,-3)
    await picture('village',-33,-1,.049,10)
  } else if(id==='valley-spiders') {
    await picture('valley',3,-7,.185,18)
    await go(5,24)
    await picture('web',2,-5,.29,23)
    await go(4,6)
    await picture('spider',0,-6,.218,11)
    await go(4,-4)
    await picture('jaws',-4,-10,.221,18)
    await go(3,-23)
  } else if(id==='leng-well'){
    await go(-5,5.8)
    await go(-3,3)
    await go(-5,1.41)
    await go(-6,0)
    await picture('brink',-10,1,-.49,12)
    await ride('leng-well','shaft')
    check(sim.frame==='underworld','Zin')
  } else {
    await go(44,-72)
    await picture('circle',7,0,.116,12)
    await go(30,-49)
    await picture('precinct',14,-19,.126,18)
    await go(21,-29)
    await picture('arch',21,-17,.13,23)
    for(const [i,[u,v]] of maze.entries()) {
      await go(u,v)
      if(i===0) await picture('annals',12,-16,.154,10)
      if(i===1) await picture('war',12.3,-18.3,.129,12)
      if(i===6) await picture('ships',34.8,-18.4,.147,18)
      if(i===7) await picture('homage',40,-6.2,.14,23)
      if(i===12) await picture('sarkomand',19.7,18.4,.131,12)
    }
    await go(-1.5,15)
    await go(-5.75,15)
    await picture('entering',-12,16.93,.13,12)
    await go(-9,15)
    await go(-9,7.53)
    await picture('hall',-5.6,-8,.128,12)
    await go(-4.14,5.6)
    await picture('altars',-10,-3,.075,23)
    await go(-2.74,.81)
    await picture('well',-10,-1,-.093,18)
    await go(-3.7,-4.73)
    await picture('throne',-10,-6,.189,12)
    await go(-5.85,-5.49)
    await step(20)
    await picture('silk',-10,-7.11,.208,12)
    await step(142)
    check(Math.hypot(p.x-x-6,p.z-z+.94)<.5,'no blackout')
    await picture('slide',7,4,.081,12)
    await ride('leng-slide','descent')
    const [a,,b]=sim.world.find('sarkomand')
    check(Math.hypot(p.x-a+14,p.z-b+8)<.2,'Sarkomand')
  }
  const info=new Blob([JSON.stringify({frames,notes,maxUpload})])
  const parts=[info,...await Promise.all(pictures)]
  return new Blob([new Uint32Array([parts.length,...parts.map(p=>p.size)]),...parts])
}

if(!await nodeOnline()) process.exit(3)
const dir=process.argv[2]??join(scratch,'leng')
mkdirSync(dir,{recursive:true})
const files=await bundle(process.cwd(),'index.html',join(scratch,'leng-bundle'))
const saves=entries.map(({site,start})=>{
  const state=newGame('surface',{position:localToFrame(site,start),forward:[0,0,-1],up:[0,1,0]})
  state.settings.hints=false
  state.settings.narration.automatic=false
  return JSON.stringify(state,(_,v)=>v instanceof Set ? [...v] : v)
})
const html=files.find(f=>f.path==='index.html')!.source
writeFileSync(html,readFileSync(html,'utf8').replace('<head>',
  `<head><script>localStorage.setItem('dreamlands',${JSON.stringify(saves)}[location.search.slice(1)])</script>`))
const errors=[]
for(const [i,{site}] of entries.entries()){
  const id=i===3?'leng-well':site.id
  const args={id,base:site.origin,maze:ways[0].map(cell)}
  const {folder,results}=await batch('Leng / '+id,files,{width:2560,height:1440,benchmark:true,timeoutSeconds:300},[
    {do:'goto',path:'index.html?'+i},
    {do:'wait',expression:'window.__READY__ === true',timeoutMs:60000},
    {do:'eval',expression:'window.requestAnimationFrame=()=>0;true'},
    {do:'key',action:'press',code:'Enter'},
    {do:'save',name:'walk.bin',expression:text(walk,args)},
  ])
  errors.push(...results.flatMap(r=>r.console??[]).filter(m=>['error','pageerror'].includes(m.type)))
  const data=readFileSync(join(folder,'walk.bin'))
  let offset=4*(1+data.readUInt32LE(0))
  function part(i:number) {return data.subarray(offset,offset+=data.readUInt32LE(4+i*4))}
  const log=part(0)
  writeFileSync(join(dir,id+'.json'),log)
  const {frames,notes,maxUpload}=JSON.parse(log.toString())
  console.log(id,'max upload',maxUpload,notes)
  if(id==='leng') assert.deepEqual(notes.filter((n:string)=>n==='leng/still'||n==='leng/dance'),['leng/still','leng/dance'])
  if(id==='monastery') assert.deepEqual(notes.filter((n:string)=>n.startsWith('monastery/') && n!=='monastery/leave'),
    ['monastery/turn','monastery/mask','monastery/extinguished','monastery/slide'])
  for(const [k,f] of frames.entries()){
    writeFileSync(join(dir,f.name+'.jpg'),part(k+1))
    console.log(f.name,f.calls,f.triangles,Math.round(f.mb)+' MB',f.median)
    if(f.median>9) errors.push(f)
  }
}
assert.deepEqual(errors,[])
