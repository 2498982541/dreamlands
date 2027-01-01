import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { arrive, visits } from '../../../src/life/visits.ts'
import { bundle, scratch } from '../../node/bundle.ts'
import { batch, nodeOnline, text } from '../../node/remote.ts'

async function photograph() {
  const {game,graph,eye,draw}=window.dreamlands
  const {sim,terrain,stream,chase}=game!
  const end=performance.now()+80000
  for(let quiet=0;quiet<14;) {
    draw(0)
    await new Promise(done=>setTimeout(done,0))
    graph.gpu.queue.drain()
    quiet=stream.entries.some(e=>e.stream.pending)||graph.gpu.queue.pendingCount?0:quiet+1
    if(performance.now()>end) throw Error('Loading '+stream.entries.filter(e=>e.stream.pending).map(e=>e.site.id))
  }
  const p=sim.position
  if(!sim.vehicle) {
    p.y=Math.max(p.y,terrain.sample('surface',p.x,p.z).height)
    p.y=sim.world.contact.support('surface',p)
  }
  for(let i=0;i<120;i++) chase.step(sim,true)
  for(let i=0;i<12;i++) draw(1/60)
  const r=graph.renderer,render=r.renderBufferDirect
  let own=0,ownCalls=0
  const models:Record<string,number>={}
  r.renderBufferDirect=(a,b,c,d,object,g)=>{
    const before=r.info.render.triangles
    render.call(r,a,b,c,d,object,g)
    for(let node=object;node;node=node.parent!) if(node.name.startsWith('road-')){
      const change=r.info.render.triangles-before
      own+=change
      ownCalls++
      models[node.name]=(models[node.name]??0)+change
      break
    }
  }
  const {triangles,calls}=draw(0)
  r.renderBufferDirect=render
  const meta=JSON.stringify({triangles,calls,own,ownCalls,models,eye:eye.toArray(),feet:p.toArray()})
  const jpg=await new Promise<Blob>(done=>r.domElement.toBlob(b=>done(b!),'image/jpeg',.95))
  return new Blob([new Uint32Array([meta.length]),meta,jpg])
}

const [out,...choose]=process.argv.slice(2)
const stops=visits.filter(v=>!choose.length||choose.includes(v.name)||choose.includes(v.name.split(',').at(-1)!))
if(!await nodeOnline())process.exit(3)
const files=await bundle(process.cwd(),'index.html',join(scratch,'gallery'))
const {folder,results}=await batch('Roads of dream',files,{width:1920,height:1080,timeoutSeconds:3000},[
  {do:'goto',path:'index.html?tier=ultra&moving='+stops[0].name},
  {do:'wait',expression:'window.__ERROR__ || window.__READY__ && window.dreamlands.game.sim.frame==="surface"',timeoutMs:120000},
  {do:'eval',expression:'window.requestAnimationFrame=()=>0;true'},
  {do:'key',action:'press',code:'Enter'},
  ...stops.flatMap((s,i)=>[...(i?[{do:'eval',expression:text(arrive,s)}]:[]),{do:'save',name:i+'.bin',expression:text(photograph)}]),
])
mkdirSync(out,{recursive:true})
const rows=stops.map(({name},i)=>{
  const bytes=readFileSync(join(folder,i+'.bin'))
  const n=bytes.readUInt32LE()+4
  writeFileSync(join(out,name+'.jpg'),bytes.subarray(n))
  return {name,...JSON.parse(bytes.subarray(4,n).toString())}
})
writeFileSync(join(out,'frames.json'),JSON.stringify(rows,null,2))
console.table(rows.map(({name,triangles,calls,own,ownCalls})=>({name,triangles,calls,own,ownCalls})))
assert.deepEqual(results.flatMap(r=>r.console??[]).filter(m=>['error','pageerror'].includes(m.type)).slice(0,4),[])
const limit=rows.filter(r=>r.triangles>2500000||r.calls>800)
// The voonith is only heard.
for(const r of rows) assert.ok((r.own>0||r.name==='voonith')&&r.own<=150000&&r.ownCalls<=40,r.name)
assert.deepEqual(limit.map(r=>r.name),[],'Whole frame exceeds 2.5 M triangles or 800 calls')
