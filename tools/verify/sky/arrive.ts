// The entries ?sky=<name> as a visitor uses them, and what an event does to a running game:
// no program may be linked, no memory may stay, no first frame may stall.
// node tools/verify/sky/arrive.ts <out> [--bundle dir]
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { names } from '../../../src/sky-events/programme.ts'
import { bundle, scratch } from '../../node/bundle.ts'
import { batch, nodeOnline, text } from '../../node/remote.ts'

async function sequence(list:string[]) {
  const {graph,draw,events}=window.dreamlands as any, sky=graph.passes.find((p:any)=>p.force)
  const gl:WebGL2RenderingContext=graph.renderer.getContext(), pixel=new Uint8Array(4), {programs}=graph.renderer.info
  events.on('tick',({clock}:any)=>{ clock.hours=24*9+15 }) // nothing is due then
  const frame=()=>{ const at=performance.now(); draw(0); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel); return performance.now()-at }
  const memory=()=>graph.gpu.queue.memory.targets
  sky.force()
  for(let i=0;i<200;i++) { frame(); if(i%20===0) await new Promise(go=>setTimeout(go,30)) }
  return list.map(name=>{
    const usual=Array.from({length:30},frame).sort((a,b)=>a-b), before=[programs.length,memory()]
    sky.force(name,.5)
    const first=Array.from({length:30},frame), during=memory()
    sky.force()
    frame()
    return {name,usual:usual[15],usualWorst:usual[29],worst:Math.max(...first),linked:programs.length-before[0],during:during-before[1],left:memory()-before[1]}
  })
}
const state=()=>{
  const {state,graph,game}=window.dreamlands as any
  return {hours:+(graph.uniforms.uTime.value/3600%24).toFixed(2),at:game.sim.position.toArray().map(Math.round),unsaved:localStorage.getItem('dreamlands')===null,title:!(window.dreamlands as any).ui.playing,frame:state.frame}
}

const {values,positionals:[out]}=parseArgs({allowPositionals:true,options:{bundle:{type:'string'}}})
if(!await nodeOnline()) { console.error('render node offline'); process.exit(3) }
const dir=values.bundle ?? join(scratch,'sky'), index=join(dir,'files.json')
if(!values.bundle || !existsSync(index)) writeFileSync(index,JSON.stringify(await bundle(process.cwd(),'index.html',dir)))
const enter=(query:string)=>[
  {do:'goto',path:'index.html?tier=high'+query},
  {do:'wait',expression:'window.__READY__ === true || window.__ERROR__',timeoutMs:120000},
  {do:'key',action:'press',code:'Enter'},
]
const pause={do:'eval',expression:'new Promise(go=>setTimeout(()=>go(true),14000))'}
const files=JSON.parse(readFileSync(index,'utf8')), size={width:1920,height:1080,timeoutSeconds:600}
mkdirSync(out,{recursive:true})
const errors:unknown[]=[]
// One page for each: a dozen loads in one job run into its deadlines.
async function visit(name:string,steps:{do:string;[key:string]:unknown}[],benchmark=false) {
  const {folder,results}=await batch('sky-'+name,files,{...size,benchmark},[...enter('&sky='+name),pause,...steps])
  errors.push(...results.flatMap(r=>r.console ?? []).filter(m=>['error','pageerror'].includes(m.type)))
  return {folder,values:results.slice(-steps.length).map(r=>r.value)}
}
for(const name of names) {
  const {folder,values:[found]}=await visit(name,[{do:'eval',expression:text(state)},{do:'shot',name:name+'.png'}])
  copyFileSync(join(folder,name+'.png'),join(out,name+'.png'))
  console.log(name,JSON.stringify(found))
  assert.ok(found.unsaved,'the visit was saved')
  assert.ok(!found.title,'still at the title')
}
const last=await visit('comet',[{do:'eval',expression:'window.requestAnimationFrame=()=>0;true'},{do:'eval',expression:text(sequence,names)}],true)
const rows:Awaited<ReturnType<typeof sequence>>=last.values[1]
for(const r of rows) console.log(r.name.padEnd(8),`usual ${r.usual.toFixed(1)} worst ${r.usualWorst.toFixed(1)} ms, first thirty frames worst ${r.worst.toFixed(1)} ms, programs +${r.linked}, targets +${(r.during/1e6).toFixed(0)} MB, left ${r.left}`)
for(const r of rows) {
  assert.equal(r.linked,0,r.name+' linked a program in play')
  assert.equal(r.left,0,r.name+' kept memory')
}
assert.deepEqual(errors,[])
