// Pictures of the rare things in the sky from the camera of the player, on the render node.
// node tools/verify/sky/index.ts <out> [--only rising,moon] [--size 1920x1080] [--bundle dir]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { rules, type Name } from '../../../src/sky-events/programme.ts'
import { bundle, scratch } from '../../node/bundle.ts'
import { batch, nodeOnline, text } from '../../node/remote.ts'
import { shots, type Shot } from './shots.ts'

async function take(list:(Shot & {event:Name;hour:number})[]) {
  const {game,draw,events,graph,camera,scene}=window.dreamlands as any
  const {sim,stream,terrain,chase}=game, {gpu,renderer}=graph, sky=graph.passes.find((p:any)=>p.force)
  const turn=game.advance, blobs:Blob[]=[]
  const breath=()=>new Promise(go=>setTimeout(go,4))
  let clock:any, shot=list[0]
  events.on('tick',(t:any)=>clock=t.clock)
  game.advance=(s:number)=>{ turn(s); camera.fov=shot.fov ?? 50; return 0 }
  draw(1/60)
  let place=''
  for(shot of list) {
    const [x,z]=shot.at, height=terrain.sample('surface',x,z).height
    sky.force(shot.plain ? undefined : shot.event,shot.t)
    sim.frame='surface'
    sim.velocity.set(0,0,0)
    sim.mode=shot.up || shot.y ? 'free' : 'walk'
    sim.position.set(x,shot.y ?? height+(shot.up ?? 0),z)
    sim.yaw=sim.facing=-shot.az*Math.PI/180
    sim.pitch=shot.el*Math.PI/180
    game.reset()
    for(let i=0;i<150;i++) chase.step(sim,true)
    const here=shot.at.join()
    const stop=performance.now()+(here===place ? 1500 : 26000)
    for(let calm=0;calm<12 && performance.now()<stop;) {
      clock.hours=24*9+shot.hour
      draw(0)
      await breath()
      gpu.queue.drain()
      calm=stream.entries.some((e:any)=>e.stream.pending) || gpu.queue.pendingCount ? 0 : calm+1
    }
    if(here!==place) {
      const until=performance.now()+3000
      while(performance.now()<until) { clock.hours=24*9+shot.hour; draw(0); await breath() }
      sim.position.y=shot.y ?? terrain.sample('surface',x,z).height+(shot.up ?? 0)
      for(let i=0;i<150;i++) chase.step(sim,true)
    }
    place=here
    for(let i=0;i<14;i++) { clock.hours=24*9+shot.hour; draw(0) }
    blobs.push(await new Promise<Blob>(done=>renderer.domElement.toBlob((b:Blob)=>done(b),'image/png')))
  }
  sky.force()
  game.advance=turn
  void scene
  return new Blob([new Uint32Array([blobs.length,...blobs.map(b=>b.size)]),...blobs])
}

const {values,positionals:[out]}=parseArgs({allowPositionals:true,options:{only:{type:'string'},size:{type:'string',default:'1920x1080'},bundle:{type:'string'}}})
if(!await nodeOnline()) { console.error('render node offline'); process.exit(3) }
const [width,height]=values.size.split('x').map(Number)
const dir=values.bundle ?? join(scratch,'sky'), index=join(dir,'files.json')
if(!values.bundle || !existsSync(index)) writeFileSync(index,JSON.stringify(await bundle(process.cwd(),'index.html',dir)))
const wanted=(values.only?.split(',') ?? Object.keys(shots)) as Name[]
const {folder,results}=await batch('sky',JSON.parse(readFileSync(index,'utf8')),{width,height,timeoutSeconds:1500},[
  {do:'goto',path:'index.html?tier=high'},
  {do:'wait',expression:'window.__READY__ === true || window.__ERROR__',timeoutMs:120000},
  {do:'eval',expression:'window.requestAnimationFrame=()=>0;true'},
  {do:'key',action:'press',code:'Enter'},
  ...wanted.map(event=>({do:'save',name:event+'.bin',
    expression:text(take,shots[event].map(s=>({...s,event,hour:rules[event].from+s.t*rules[event].length})))})),
])
mkdirSync(out,{recursive:true})
for(const event of wanted) {
  const data=readFileSync(join(folder,event+'.bin')), n=data.readUInt32LE()
  let at=4*(n+1)
  for(let i=0;i<n;i++) writeFileSync(join(out,`${event}-${shots[event][i].name}.png`),data.subarray(at,at+=data.readUInt32LE(4+4*i)))
}
const errors=results.flatMap(r=>r.console ?? []).filter(m=>['error','pageerror'].includes(m.type))
if(errors.length) { console.log(JSON.stringify(errors).slice(0,4000)); process.exitCode=1 }
