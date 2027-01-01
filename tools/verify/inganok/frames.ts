import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { newGame } from '../../../src/core/save.ts'
import type { DreamClock } from '../../../src/core/clock.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { SiteDef } from '../../../src/core/site.ts'
import { site as city } from '../../../src/regions/inganok/site.ts'
import { site as urg } from '../../../src/regions/urg/site.ts'
import { site as selarn } from '../../../src/regions/selarn/site.ts'
import { crown, quay, shrine } from '../../../src/regions/inganok/plan.ts'
import { batch, nodeOnline, text } from '../../node/remote.ts'
import { bundle, scratch } from '../../node/bundle.ts'

declare const onyxFrame:typeof requestAnimationFrame

function point(site:SiteDef,name:string,x:number,y:number,z:number,hour:number,yaw:number,pitch:number,mode:'walk'|'aboard'='walk') {
  const position=localToFrame(site,[x,y,z])
  return {name,position,hour,yaw:yaw+site.yaw,pitch,mode}
}
const views=[
  point(city,'01-sail',0,-17.5,253,15.3,0,.236,'aboard'),
  point(city,'02-quay',-1,quay,193,18.25,0,.246),
  point(city,'03-inn',16,quay,153,20.81,.15,.231),
  point(city,'04-gate',0,quay,151,14.143,.002,.46),
  point(city,'05-god',0,crown,69,17.28,-1.56,.387),
  point(city,'06-street',3.63,crown,63.95,13.65,.015,.061),
  point(city,'07-bronze',-3.4,crown,65,21.29,-.012,.089),
  point(city,'08-square',2,0,25,15.65,.134,.084),
  point(city,'09-seven',-8,0,5,15.661,-.117,.075),
  point(city,'10-lodges',1,-3.24,-20.3,9.93,.13,.166),
  point(city,'11-ascent',-15,0,-32,15.28,-.19,.316),
  point(city,'12-west',-2,0,1,13.36,.99,.303),
  point(city,'13-bell',7,shrine,-74,15.012,.61,.85),
  point(city,'13-return',0,shrine,-76,21.71,Math.PI,-.056),
  point(city,'14-garden',95,shrine,-4,8.33,0,.33),
  point(city,'15-pool',94,shrine,-14,18.7,1.04,.235),
  point(city,'16-dome',89,shrine,-19,10.425,-.108,.51),
  point(city,'17-caravan',84,shrine,-90,15.45,-.749,.236),
  point(urg,'18-urg',-4.5,0,57,7.25,.002,.217),
  point(selarn,'19-selarn',41,0,0,17.87,1.57,.227),
]

// Use the normal player camera, ships, people, shore vegetation and all streamed neighbours.
async function expose(poses:typeof views) {
  const {game,draw,graph,events,eye}=window.dreamlands
  const {sim,chase,stream}=game!, canvas=graph.renderer.domElement
  const gl=graph.renderer.getContext(), pixel=new Uint8Array(4)
  const prints:Blob[]=[], log:object[]=[]
  const print=document.createElement('canvas')
  print.width=1920
  print.height=1080
  const paper=print.getContext('2d')!
  paper.imageSmoothingQuality='high'
  let clock:DreamClock
  events.on('tick',tick=>clock=tick.clock)
  draw(0)
  const boat=sim.vehicles.find(v=>v.home==='inganok' && v.kind==='galley')!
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
    const ship=mode==='aboard'
    const facing=ship?yaw-.31:yaw
    const [x,y,z]=position
    sim.position.set(x,y,z)
    sim.restore({mode,vehicle:ship?boat.id:-1,harbour:'',pitch,
      yaw:yaw-(ship?.79:.16),facing,fleet:mode==='walk'?[]:[
        {id:boat.id,frame:'surface',position:[x,0,z],yaw:facing}]})
    clock!.hours=hour
    sim.world.contact.grounded=mode==='walk'
    game!.reset()
    await settle()
    for(let j=0;j<190;j++) chase.step(sim,true)
    events.emit('tick',{seconds:3,clock:clock!})
    await settle()
    if(name==='08-square') {
      const eventsSeen:string[]=[]
      const root=stream.entries.find(e=>e.site.id==='inganok')!.stream.root
      const files=root.getObjectByName('masked-priest')!.children[0] as import('three').InstancedMesh
      const at=(seconds:number)=>{clock.hours=15+seconds/120; draw(0)}
      at(-.1)
      const off=events.on('event',e=>{if(e.site==='inganok') eventsSeen.push(e.name)})
      at(0)
      at(3)
      at(32)
      if(files.count!==63||!root.getObjectByName('ritual-fire')!.visible) throw Error('Procession')
      at(110)
      if(files.count as number!==0||!root.getObjectByName('stain')!.visible) throw Error('Stain')
      off()
      if(eventsSeen.join()!=='bell,priests-moving,stain') throw Error(eventsSeen.join())
      clock!.hours=hour
    }
    function frame() {
      const before=performance.now(),report=draw(0)
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      return {ms:performance.now()-before,report}
    }
    for(let i=0;i<40;i++) {
      frame()
      await new Promise(onyxFrame)
    }
    const runs=Array.from({length:120},frame)
    const ms=runs.map(r=>r.ms).sort((a,b)=>a-b)
    const {triangles,calls,memory}=runs.at(-1)!.report
    const cpu=runs.map(r=>r.report.cpu.simulation+r.report.cpu.prepare).sort((a,b)=>a-b)
    log.push({name,mode,eye:eye.toArray(),hour,triangles,calls,median:ms[60],p99:ms[118],cpu:cpu[60],
      memory:memory.geometry+memory.textures+memory.targets,maxUpload,samples:graph.colour.samples,
      size:[canvas.width,canvas.height],error:gl.getError()})
    paper.drawImage(canvas,0,0,1920,1080)
    prints.push(await new Promise<Blob>(done=>print.toBlob(b=>done(b!),'image/jpeg',.958)))
  }
  const parts=[new Blob([JSON.stringify(log)]),...prints]
  return new Blob([new Uint32Array([parts.length,...parts.map(p=>p.size)]),...parts])
}

if(!await nodeOnline()) process.exit(3)
const out=process.argv[2]??join(scratch,'onyx')
mkdirSync(out,{recursive:true})
const state=newGame('surface',{position:views[0].position,forward:[0,0,-1],up:[0,1,0]})
state.settings.narration.automatic=false
state.settings.hints=false
const save=JSON.stringify(state,(_,v)=>v instanceof Set?[...v]:v)
const files=await bundle(process.cwd(),'index.html',join(scratch,'onyx-bundle'))
const {source}=files.find(f=>f.path==='index.html')!
writeFileSync(source,readFileSync(source,'utf8').replace('<head>',
  `<head><script>localStorage.setItem('dreamlands',${JSON.stringify(save)})</script>`))
const {folder,results}=await batch('Inganok',files,{width:2560,height:1440,benchmark:true,timeoutSeconds:840},[
  {do:'goto',path:'index.html'},
  {do:'wait',expression:'window.__READY__ === true',timeoutMs:120000},
  {do:'eval',expression:'window.onyxFrame=requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;true'},
  {do:'key',action:'press',code:'Enter'},
  {do:'save',name:'onyx.bin',expression:text(expose,views)},
])
const errors=results.flatMap(r=>r.console??[]).filter(m=>m.type==='error'||m.type==='pageerror')
const bytes=readFileSync(join(folder,'onyx.bin'))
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
  assert.ok(!r.error && r.triangles<=2_500_000 && r.calls<=800 && r.median<=13 && r.memory<=1.4e9 && r.maxUpload<=2e6,r.name)
}
