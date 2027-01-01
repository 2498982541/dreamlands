import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { newGame } from '../../../src/core/save.ts'
import type { DreamClock } from '../../../src/core/clock.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { SiteDef } from '../../../src/core/site.ts'
import { site as zakarion } from '../../../src/regions/zakarion/site.ts'
import { site as baharna } from '../../../src/regions/baharna/site.ts'
import { site as tanarian } from '../../../src/regions/tanarian-hills/site.ts'
import { gates, hut, pin, rain, trail } from '../../../src/regions/tanarian-hills/plan.ts'
import { crown, level, quay, square } from '../../../src/regions/zakarion/plan.ts'
import { batch, nodeOnline, text } from '../../node/remote.ts'
import { bundle, scratch } from '../../node/bundle.ts'

declare const nextFrame:typeof requestAnimationFrame

type Pose={name:string,position:Vec3,hour:number,yaw:number,pitch:number,mode:'walk'|'aboard'|'free',via?:Vec3[]}
// x, z and the point looked at in local metres. The feet find the floor under y.
function point(site:SiteDef,name:string,[x,y,z]:Vec3,[a,b]:readonly [number,number],pitch=.1,mode:Pose['mode']='walk',hour=17):Pose {
  return {name,position:localToFrame(site,[x,y,z]),hour,yaw:Math.atan2(x-a,z-b)+site.yaw,pitch,mode}
}
const all:Pose[]=[
  point(zakarion,'zak-01-ship',[70,.5,440],[-10,-20],.12,'aboard'),
  point(zakarion,'zak-02-near',[60,.5,300],[-20,-60],.2,'aboard'),
  point(zakarion,'zak-03-pier',[0,1.15,176],[0,0],.26),
  point(zakarion,'zak-04-quay',[-3,quay,125],[1,60],.24),
  point(zakarion,'zak-05-stair',[1,level(1),84],[0,30],.22),
  point(zakarion,'zak-06-shelf-street',[-14,level(2),74],[-100,73],.10),
  point(zakarion,'zak-07-pools',[-10,square,33],[-1,-60],.2),
  point(zakarion,'zak-08-street',[-29.5,square,29],[-30,-40],.10),
  point(zakarion,'zak-09-lane',[61,square,31],[61,-40],.12),
  point(zakarion,'zak-10-second',[8.8,square,-38],[0,-90],.3),
  point(zakarion,'zak-11-porch',[-7,crown,-81],[3,-110],.34),
  point(zakarion,'zak-12-nave',[4.4,crown,-101],[0,-140],.12),
  point(zakarion,'zak-13-readers',[-4.6,crown,-110],[1,-122],-.05),
  point(zakarion,'zak-14-aisle',[-13.5,crown,-117],[-30,-121],.16),
  point(zakarion,'zak-15-out',[1.8,crown,-146],[0,-160],.16),
  point(zakarion,'zak-16-gate',[2.4,crown,-158.5],[0,-167],.04),
  point(zakarion,'zak-17-back',[3,crown,-83],[-2,60],.0),
  point(zakarion,'zak-18-court',[77,square,-13],[97,-32],.0),
  point(zakarion,'zak-19-above',[-120,92,120],[20,-70],-.12,'free'),
  point(zakarion,'zak-20-hill',[128,square+4,-20],[0,-60],.12),
]
{
  const up=(i:number,look:number,pitch:number,name:string,hour=11)=>{ const [x,z,y]=trail[i],[a,b]=trail[look]; return point(tanarian,name,[x,y,z],[a,b],pitch,'walk',hour) }
  all.push(point(tanarian,'tan-01-road',[1640-1680,16.05,2172-1880],[gates[0].x,gates[0].z],.2,'walk',11),up(0,3,.24,'tan-02-mile'),up(1,3,.24,'tan-03-dawn'),up(9,11,.18,'tan-04-storm'),up(14,16,.18,'tan-05-night'),
    up(16,21,.10,'tan-06-through'),up(19,21,.16,'tan-07-noon'),point(tanarian,'tan-08-rain',[rain.x+6.5*Math.sin(rain.yaw)+.6,rain.y,rain.z+6.5*Math.cos(rain.yaw)],[rain.x,rain.z],.16,'walk',11),
    point(tanarian,'tan-09-rain-near',[rain.x+2.6*Math.sin(rain.yaw),rain.y,rain.z+2.6*Math.cos(rain.yaw)],[rain.x,rain.z],.10,'walk',11),
    point(tanarian,'tan-10-celephais',[trail[24][0],trail[24][2],trail[24][1]],[-430,-60],.0,'walk',16),point(tanarian,'tan-11-hut',[hut.x+6,hut.y+.5,hut.z+7],[hut.x,hut.z],.08,'walk',11),
    point(tanarian,'tan-12-halt',[pin[0]+5,pin[1]+1,pin[2]+6],[rain.x,rain.z],.2,'walk',11),{...up(16,13,.12,'tan-13-back'),via:Array.from({length:11},(_,i)=>{ const [x,z,y]=trail[27-i]; return localToFrame(tanarian,[x,y,z]) })},point(tanarian,'tan-14-dusk',[1590-1680,29,2137-1880],[gates[0].x,gates[0].z],.2,'walk',18.6))
}
// What an older town and the bare country cost in the same run.
if(process.argv[3]?.includes('ref')) all.push(point(baharna,'ref-baharna',[2.6,1.25,131],[-3,97],.2),point(tanarian,'ref-country',[1960-1680,20,1700-1880],[200,-100],.1,'walk',11))
const only=process.argv[3], views=all.filter(v=>!only||only.split(',').some(k=>v.name.includes(k)))

// Use the normal player camera, ships, people, shore vegetation and all streamed neighbours.
async function expose({poses,bare}:{poses:typeof views,bare:boolean}) {
  const {game,draw,graph,events,eye}=window.dreamlands
  const {sim,chase,stream}=game!, canvas=graph.renderer.domElement
  const gl=graph.renderer.getContext(), pixel=new Uint8Array(4)
  const prints:Blob[]=[], log:object[]=[]
  let clock:DreamClock
  events.on('tick',tick=>clock=tick.clock)
  draw(0)
  const boat=sim.vehicles.find(v=>v.kind==='galley')!
  let maxUpload=0
  async function settle(at='') {
    let n=0
    do {
      let frame
      try { frame=draw(0) } catch(e) { throw Error(at+' '+(e as Error).message+' '+stream.entries.map(s=>s.stream.id+':'+s.stream.state).filter(s=>!/resident/.test(s)).join()) }
      maxUpload=Math.max(frame.uploaded,maxUpload)
      await new Promise(done=>setTimeout(done,0))
      if(++n>1500) throw Error('streaming stalled')
    } while(n<9||graph.gpu.queue.pendingCount||stream.entries.some(e=>e.stream.pending))
  }
  for(const {name,position,hour,yaw,pitch,mode,via=[]} of poses) {
    if(bare) for(const e of stream.entries) if(['tanarian-hills','zakarion'].includes(e.stream.id)) e.stream.root.scale.setScalar(1e-5)
    const ship=mode==='aboard', floating=mode==='free'
    const facing=ship?yaw-.31:yaw
    const [x,y,z]=position
    sim.position.set(x,y,z)
    sim.restore({mode,vehicle:ship?boat.id:-1,harbour:'',pitch,
      yaw:yaw-(ship?.79:floating?0:.16),facing,fleet:!ship?[]:[
        {id:boat.id,frame:'surface',position:[x,0,z],yaw:facing}]})
    clock!.hours=hour
    sim.world.contact.grounded=mode==='walk'
    game!.reset()
    await settle(name)
    // Come on foot, so that ground and grass are laid the way a walker has them laid.
    for(const p of via) { sim.position.set(...p); sim.world.contact.grounded=true; await settle(name) }
    if(via.length) sim.position.set(x,y,z)
    for(let j=0;j<190;j++) chase.step(sim,true)
    events.emit('tick',{seconds:3,clock:clock!})
    await settle(name)
    function frame() {
      const before=performance.now(),report=draw(0)
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      return {ms:performance.now()-before,report}
    }
    for(let i=0;i<40;i++) {
      frame()
      await new Promise(nextFrame)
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
const [w,h]=(process.env.SIZE??'2560x1440').split('x').map(Number)
const out=process.argv[2]??join(scratch,'places')
mkdirSync(out,{recursive:true})
const state=newGame('surface',{position:views[0].position,forward:[0,0,-1],up:[0,1,0]})
state.settings.narration.automatic=false
state.settings.hints=false
const save=JSON.stringify(state,(_,v)=>v instanceof Set?[...v]:v)
const files=await bundle(process.cwd(),'index.html',join(scratch,'places-bundle'))
const {source}=files.find(f=>f.path==='index.html')!
writeFileSync(source,readFileSync(source,'utf8').replace('<head>',
  `<head><script>localStorage.setItem('dreamlands',${JSON.stringify(save)})</script>`))
const {folder,results}=await batch(basename(process.cwd()),files,{width:w,height:h,benchmark:true,timeoutSeconds:900},[
  {do:'goto',path:'index.html?tier=high'},
  {do:'wait',expression:'window.__READY__ === true',timeoutMs:120000},
  {do:'eval',expression:'window.nextFrame=requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;true'},
  {do:'key',action:'press',code:'Enter'},
  {do:'save',name:'places.bin',expression:text(expose,{poses:views,bare:!!process.env.BARE})},
])
const errors=results.flatMap(r=>r.console??[]).filter(m=>m.type==='error'||m.type==='pageerror')
const bytes=readFileSync(join(folder,'places.bin'))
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
  assert.deepEqual(r.size,[w,h])
  assert.equal(r.samples,4)
  assert.ok(!r.error && r.triangles<=2_500_000 && r.calls<=800 && r.median<=13 && r.memory<=1.4e9 && r.maxUpload<=2e6,r.name)
}
