import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { newGame } from '../../../src/core/save.ts'
import type { DreamClock } from '../../../src/core/clock.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { SiteDef } from '../../../src/core/site.ts'
import { site as t } from '../../../src/regions/thran/site.ts'
import { site as k } from '../../../src/regions/kiran/site.ts'
import { site as j } from '../../../src/regions/kled/site.ts'
import { site as h } from '../../../src/regions/hlanith/site.ts'
import { site as o } from '../../../src/regions/oukranos/site.ts'
import { batch,nodeOnline,text } from '../../node/remote.ts'
import { bundle,scratch } from '../../node/bundle.ts'
import { bakedTerrain } from '../../world/runtime.ts'

const land=bakedTerrain('build/assets/world')
function look(s:SiteDef,name:string,hour:number,x:number,y:number,z:number,azimuth:number,pitch:number,
  mode:'walk'|'aboard'|'free'='walk') {
  const [u,,v]=localToFrame(s,[x,0,z])
  const height=y||land.sample.height('surface',u,v)
  return {name,hour,position:localToFrame(s,[x,height,z]),yaw:s.yaw+azimuth,pitch,mode,site:s.id}
}

const views=[
  look(t,'01-meadow',16.65,-416,0,27,-1.48,.292),
  look(t,'02-the-rise',15.3,166,0,161,1.03,.47),
  look(t,'03-river',15.6,66,19.25,267,.61,.152,'aboard'),
  look(t,'04-quay',15.5,38,20,235,1.06,.368),
  look(t,'05-gate',13.8,1,18.299,250,-.14,.35),
  look(t,'06-tunnel',14.9,1.2,20,196,.025,.2),
  look(t,'07-bazaar',11.6,4.4,20,157,-1.7,.212),
  look(t,'08-court',10.1,-3,20,159,-.39,.269),
  look(t,'09-by-lamplight',336,6,20,150,1.76,.324),
  look(t,'10-terraces',12.7,0,27,122,-.136,.42),
  look(t,'11-above-the-mist',17.62,-310,201,310,-.74,-.003,'free'),
  look(t,'12-kindled-spires',17.99,-365,0,62,-1.423,.366),
  look(k,'13-jasper',9.2,-14,0,110,-.22,.297),
  look(k,'14-the-channels',10.8,41,0,107,.49,.234),
  look(k,'15-terrace',10,2.8,40.95,54,.035,.374),
  look(k,'16-palanquin',11.7,6.55,48.15,21.91,-1.045,.157),
  look(k,'17-to-the-shrine',14.1,8,48.15,17,.02,-.198),
  look(k,'18-night-song',336,7.48,38.43,-11.45,2.21,-.102),
  look(j,'19-jungle',14.5,39,0,65,.52,.034),
  look(j,'20-the-turn',16.7,14,0,47,.58,.23),
  look(j,'21-palace',16.5,1.23,0,32,.286,.342),
  look(j,'22-ajar',336,2.9,18.2,16,.33,.385),
  look(j,'23-guardians',15.8,.2,18.26,-1,3.28,.21),
  look(h,'24-harbour',10.7,0,1.15,161,.06,.165),
  look(h,'25-port',15.6,33.25,1.24,143,.18,.184),
  look(h,'26-market',10.4,2,8.14,32,.18,.19),
  look(o,'27-garden',11.2,1,65.5,-.18,-1.16,.087),
  look(o,'28-river',14.5,0,66.368,22,-1.04,.019),
  look(t,'29-north-road',13.1,-343,0,49,-1.57,.352),
  look(t,'30-spires',17.83,-473,0,-18,-1.62,.357),
  look(t,'31-riverbank',11.3,-97,0,222,-.047,.46),
  look(t,'32-white-street',10.2,-26.5,20,163.5,-1.446,.313),
  look(t,'33-summit',14.3,7,51,10,.9,.285),
  look(t,'34-dawn',6.6,11,20.05,219,-1.21,.42),
  look(k,'35-seven',16.4,42,0,-92,2.69,.36),
  look(k,'36-temple',11.9,-4,0,119,-.14,.302),
  look(k,'37-water',11.3,-7.8,38.43,-11.4,-1.98,-.212),
  look(k,'38-arcade',15.9,-20,48.15,20,1.55,.193),
  look(j,'39-arcade',14.95,-28,18.2,15,-1.54,.33),
  look(j,'40-leaves',14.7,-21,0,30,-1.013,.32),
  look(j,'41-open',12.15,-3.4,18.2,16,-.59,.489),
  look(h,'42-gate',12.5,2,0,90,-.16,.27),
  look(h,'43-merchant',14.22,1,8.14,8,-2.27,.15),
  look(o,'44-bridge',16.4,35,0,-33,2.04,.106),
  look(o,'45-bank',9.5,145,0,-41,1.84,.056),
  look(t,'46-wharf',14.85,-42,20,232,-1.11,.542),
  look(t,'47-vanishing',17.38,-441,0,-58,-1.757,.331),
  look(t,'48-rows',9.21,-171,0,158,-.04,.395),
  look(t,'49-court',16.19,7.3,20,155,1.11,.218),
  look(t,'50-rise',17.36,-327,0,-106,-1.93,.298),
  look(k,'51-kiran',9.8,15,0,125,.049,.286),
  look(k,'52-prayer',14.6,0,48.15,23,.18,.28),
  look(j,'53-threshold',13.4,-3,0,30,-.013,.484),
  look(j,'54-ivory',14.4,-31,0,28.7,-1.19,.304),
  look(h,'55-wharf',15.81,-30.94,1.24,154,-.411,.126),
  look(o,'56-three-ways',11.8,0,66.872,-22,2.18,.041),
]

declare const nextFrame:typeof requestAnimationFrame
async function expose(poses:typeof views) {
  const {game,draw,graph,events,eye}=window.dreamlands
  const {sim,chase,stream}=game!, canvas=graph.renderer.domElement
  const gl=graph.renderer.getContext(), pixel=new Uint8Array(4)
  const prints:Blob[]=[], log:object[]=[]
  const shot=document.createElement('canvas')
  shot.width=1920
  shot.height=1080
  const output=shot.getContext('2d')!
  let clock:DreamClock
  events.on('tick',tick=>clock=tick.clock)
  draw(0)
  const boat=sim.vehicles.find(v=>v.home==='thran' && v.kind==='galley')!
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
  for(const {name,position,hour,yaw,pitch,mode,site} of poses) {
    const ship=mode==='aboard'
    const facing=ship?yaw-.31:yaw
    const [x,y,z]=position
    sim.position.set(x,y,z)
    sim.restore({mode,vehicle:ship?boat.id:-1,harbour:'',pitch,
      yaw:yaw-(ship?.79:0),facing,fleet:ship?[
        {id:boat.id,frame:'surface',position:[x,y,z],yaw:facing}]:[{id:boat.id,frame:'surface',position:boat.station.toArray(),yaw:boat.stationYaw}]})
    clock!.hours=hour
    sim.world.contact.grounded=mode==='walk'
    game!.reset()
    await settle()
    for(let j=0;j<190;j++) chase.step(sim,true)
    events.emit('tick',{seconds:3,clock:clock!})
    await settle()
    const loaded=stream.entries.find(e=>e.site.id===site)!.stream.state
    if(loaded!=='active') throw Error(name+' '+loaded)
    function frame() {
      const before=performance.now(),report=draw(0)
      gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      return {ms:performance.now()-before,report}
    }
    for(let i=0;i<40;i++) {
      frame()
      await new Promise(nextFrame)
    }
    const runs=Array.from({length:61},frame)
    const ms=runs.map(r=>r.ms).sort((a,b)=>a-b)
    const {triangles,calls,memory}=runs.at(-1)!.report
    const cpu=runs.map(r=>r.report.cpu.simulation+r.report.cpu.prepare).sort((a,b)=>a-b)
    log.push({name,mode,eye:eye.toArray(),hour,triangles,calls,median:ms[30],max:ms[60],cpu:cpu[30],
      memory:memory.geometry+memory.textures+memory.targets,maxUpload,samples:graph.colour.samples,
      size:[canvas.width,canvas.height],error:gl.getError()})
    output.drawImage(canvas,0,0,1920,1080)
    prints.push(await new Promise<Blob>(done=>shot.toBlob(b=>done(b!),'image/jpeg',.958)))
  }
  const parts=[new Blob([JSON.stringify(log)]),...prints]
  return new Blob([new Uint32Array([parts.length,...parts.map(p=>p.size)]),...parts])
}

if(!await nodeOnline()) process.exit(3)
const out=process.argv[2]??join(scratch,'river')
mkdirSync(out,{recursive:true})
const state=newGame('surface',{position:views[0].position,forward:[0,0,-1],up:[0,1,0]})
state.settings.narration.automatic=false
state.settings.hints=false
state.settings.quality='high'
const save=JSON.stringify(state,(_,v)=>v instanceof Set?[...v]:v)
const files=await bundle(process.cwd(),'index.html',join(scratch,'river-bundle'))
const {source}=files.find(f=>f.path==='index.html')!
writeFileSync(source,readFileSync(source,'utf8').replace('<head>',
  `<head><script>localStorage.setItem('dreamlands',${JSON.stringify(save)})</script>`))
const {folder,results}=await batch('Oukranos',files,{width:2560,height:1440,benchmark:true,timeoutSeconds:1200},[
  {do:'goto',path:'index.html'},
  {do:'wait',expression:'window.__READY__ === true',timeoutMs:120000},
  {do:'eval',expression:'window.nextFrame=requestAnimationFrame.bind(window);window.requestAnimationFrame=()=>0;true'},
  {do:'key',action:'press',code:'Enter'},
  {do:'save',name:'river.bin',expression:text(expose,views)},
])
const errors=results.flatMap(r=>r.console??[]).filter(m=>m.type==='error'||m.type==='pageerror')
console.log(errors)
const bytes=readFileSync(join(folder,'river.bin'))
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
