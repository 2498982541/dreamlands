import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { newGame } from '../../../src/core/save.ts'
import type { DreamClock } from '../../../src/core/clock.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { SiteDef } from '../../../src/core/site.ts'
import { site as zar } from '../../../src/regions/zar/site.ts'
import { site as thalarion } from '../../../src/regions/thalarion/site.ts'
import { site as xura } from '../../../src/regions/xura/site.ts'
import { site as town } from '../../../src/regions/sona-nyl/site.ts'
import { site as capes } from '../../../src/regions/crystal-headlands/site.ts'
import { batch, nodeOnline, text } from '../../node/remote.ts'
import { bundle, scratch } from '../../node/bundle.ts'

declare const coastFrame:typeof requestAnimationFrame

function point(site:SiteDef,name:string,x:number,y:number,z:number,hour:number,yaw:number,pitch:number,mode:'walk'|'aboard'|'free'='walk') {
  const position=localToFrame(site,[x,y,z])
  return {name,position,hour,yaw:yaw+site.yaw,pitch,mode}
}
const views=[
  point(zar,'zar-passing',130,.5,379,9,.61,.226,'aboard'),
  point(zar,'open-water',0,.5,2310,9,3.14,.17,'aboard'),
  point(zar,'zar-approach',-83,.5,347,15.5,-.04,.235,'aboard'),
  point(zar,'green-terraces',142,7,388,9.25,.51,.217,'free'),
  point(zar,'zar-quay',0,1.15,260,15.5,-.08,.384),
  point(zar,'zar-meadow',1,11,133,10,.46,.35),
  point(zar,'zar-colonnade',-3,32.16,-9,17.8,-2.56,.34),
  point(zar,'zar-return',1,22,73,16.17,-2.94,.033),
  point(thalarion,'thalarion-sea',-80,.5,439,13,-.46,.24,'aboard'),
  point(thalarion,'grey-walls',38,8,338,16.78,.24,.42,'free'),
  point(thalarion,'akariel',-1.2,1.15,259,16.3,-.147,.48),
  point(thalarion,'bones',-4,1.14,173,14,-.23,.23),
  point(thalarion,'ossuary',8,1.14,164,16.7,.35,.022),
  point(thalarion,'towers',5,31.14,16,17.5,.21,.51),
  point(thalarion,'return',1,1.14,164,336,3.14,.28),
  point(xura,'xura-groves',-48,.5,290,11.4,-.33,.227,'aboard'),
  point(xura,'xura-sea',-89,5.7,255,9.4,-.58,.214,'free'),
  point(xura,'xura-shore',1,1,179,13,.19,.23),
  point(xura,'xura-wind',.12,1,152,13,-.53,.035),
  point(xura,'xura-sleepers',.74,1,149,13,-1.26,-.065),
  point(xura,'xura-hill',0,67,8,17.8,2.74,.18),
  point(capes,'crystal-moon',0,9.5,333,336,0,.453,'free'),
  point(capes,'crystal-east',204,.5,397,339.5,.659,.248,'aboard'),
  point(capes,'crystal-opal',-27,.5,452,17.8,-.08,.25,'aboard'),
  point(capes,'crystal-channel',-11,.5,161,10,.93,.18,'aboard'),
  point(town,'sona-landing',0,1.15,566,336,0,.19),
  point(town,'sona-white-walk',-1,1.11,534,14,0,.27),
  point(town,'sona-harbour',0,8,411,16,.094,.36),
  point(town,'sona-nyl',1,60.11,-554,11,.12,.25),
  point(town,'sona-garden',-22,60,-552,17.8,.6,.17),
]

// Use the normal player camera, ships, people, shore vegetation and all streamed neighbours.
async function expose(poses:typeof views) {
  const {game,draw,graph,events,eye}=window.dreamlands
  const {sim,chase,stream}=game!, canvas=graph.renderer.domElement
  const gl=graph.renderer.getContext(), pixel=new Uint8Array(4)
  const prints:Blob[]=[], log:object[]=[]
  let clock:DreamClock
  events.on('tick',tick=>clock=tick.clock)
  draw(0)
  const boat=sim.vehicles.find(v=>v.home==='zar' && v.kind==='galley')!
  let maxUpload=0
  async function settle() {
    let n=0
    do {
      const frame=draw(0)
      maxUpload=Math.max(frame.uploaded,maxUpload)
      await new Promise(done=>setTimeout(done,0))
      if(++n>1500) throw Error('streaming stalled')
    } while(n<9||graph.gpu.queue.pendingCount||stream.entries.some(e=>e.stream.pending))
  }
  for(const {name,position,hour,yaw,pitch,mode} of poses) {
    const ship=mode==='aboard', floating=mode==='free'
    const facing=ship?yaw-.31:yaw
    const [x,y,z]=position
    sim.position.set(x,y,z)
    const d=floating?52:0
    sim.restore({mode,vehicle:ship?boat.id:-1,harbour:'',pitch,
      yaw:yaw-(ship?.79:floating?0:.16),facing,fleet:mode==='walk'?[]:[
        {id:boat.id,frame:'surface',position:[x-d*Math.sin(yaw),0,z-d*Math.cos(yaw)],yaw:facing}]})
    clock!.hours=hour
    sim.world.contact.grounded=mode==='walk'
    game!.reset()
    await settle()
    for(let j=0;j<190;j++) chase.step(sim,true)
    events.emit('tick',{seconds:3,clock:clock!})
    await settle()
    function frame() {
      const before=performance.now(),report=draw(0)
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      return {ms:performance.now()-before,report}
    }
    for(let i=0;i<40;i++) {
      frame()
      await new Promise(coastFrame)
    }
    const runs=Array.from({length:120},frame)
    const ms=runs.map(r=>r.ms).sort((a,b)=>a-b)
    const {triangles,calls,memory}=runs.at(-1)!.report
    const cpu=runs.map(r=>r.report.cpu.simulation+r.report.cpu.prepare).sort((a,b)=>a-b)
    log.push({name,mode,eye:eye.toArray(),hour,triangles,calls,median:ms[60],p99:ms[118],cpu:cpu[60],
      memory:memory.geometry+memory.textures+memory.targets,maxUpload,samples:graph.colour.samples,
      size:[canvas.width,canvas.height],error:gl.getError()})
    prints.push(await new Promise<Blob>(done=>canvas.toBlob(b=>done(b!),'image/jpeg',.958)))
  }
  const parts=[new Blob([JSON.stringify(log)]),...prints]
  return new Blob([new Uint32Array([parts.length,...parts.map(p=>p.size)]),...parts])
}

if(!await nodeOnline()) process.exit(3)
const out=process.argv[2]??join(scratch,'coast')
mkdirSync(out,{recursive:true})
const state=newGame('surface',{position:views[0].position,forward:[0,0,-1],up:[0,1,0]})
state.settings.narration.automatic=false
state.settings.hints=false
const save=JSON.stringify(state,(_,v)=>v instanceof Set?[...v]:v)
const files=await bundle(process.cwd(),'index.html',join(scratch,'coast-bundle'))
const {source}=files.find(f=>f.path==='index.html')!
writeFileSync(source,readFileSync(source,'utf8').replace('<head>',
  `<head><script>localStorage.setItem('dreamlands',${JSON.stringify(save)})</script>`))
const {folder,results}=await batch('White Ship',files,{width:2560,height:1440,benchmark:true,timeoutSeconds:360},[
  {do:'goto',path:'index.html'},
  {do:'wait',expression:'window.__READY__ === true',timeoutMs:120000},
  {do:'eval',expression:'window.coastFrame=requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;true'},
  {do:'key',action:'press',code:'Enter'},
  {do:'save',name:'coast.bin',expression:text(expose,views)},
])
const errors=results.flatMap(r=>r.console??[]).filter(m=>m.type==='error'||m.type==='pageerror')
const bytes=readFileSync(join(folder,'coast.bin'))
const count=bytes.readUInt32LE()
let offset=(1+count)*4
for(let i=0;i<count;i++) {
  const data=bytes.subarray(offset,offset+=bytes.readUInt32LE(4+i*4))
  writeFileSync(join(out,i?views[i-1].name+'.jpg':'frames.json'),data)
}
const report=JSON.parse(readFileSync(join(out,'frames.json'),'utf8'))
console.table(report.map(({name,median,cpu,triangles,calls,samples}:typeof report[number])=>({name,median,cpu,triangles,calls,samples})))
assert.deepEqual(errors,[])
for(const r of report) {
  assert.deepEqual(r.size,[2560,1440])
  assert.equal(r.samples,4)
  assert.ok(!r.error && r.triangles<=2_500_000 && r.calls<=800 && r.median<=9 && r.memory<=1.4e9 && r.maxUpload<=2e6,r.name)
}
