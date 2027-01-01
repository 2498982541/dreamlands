import assert from 'node:assert/strict'
import { localToFrame } from '../../src/core/coordinates.ts'
import type { FrameId, Vec3 } from '../../src/core/frames.ts'
import type { DreamClock } from '../../src/core/clock.ts'
import sources from '../../content/passages.json' with {type:'json'}
import { readSite, siteIds } from '../bake/sites.ts'
import { batch, text } from './remote.ts'
import { bundle, scratch } from './bundle.ts'

interface Arrival { id:string; frame:FrameId; eye:Vec3; target:Vec3; mesh:string; site:string; share:number }

// Each page is a first visit, so another passage's cooldown cannot mask a bad binding.
async function confirm(a:Arrival) {
  const {state,game,ui,events,graph,draw}=window.dreamlands
  const {sim,stream,chase}=game!
  state.heard.clear()
  for(const p of ui!.audio.library.passages) if(p.id!==a.id) state.heard.add(p.id)
  let clock:DreamClock
  events.on('tick',e=>clock=e.clock)
  sim.frame=a.frame
  sim.mode='free'
  sim.position.set(...a.eye)
  game!.reset()
  const [x,y,z]=a.target, [u,v,w]=a.eye
  function look(yaw:number,pitch:number) {
    sim.yaw=yaw
    sim.pitch=pitch
    for(let i=0;i<140;i++) chase.step(sim,true)
    draw(0)
  }
  look(0,0)
  while(stream.entries.some(e=>e.stream.pending)) {
    await new Promise(done=>setTimeout(done,0))
    graph.gpu.queue.drain()
  }
  const hours:Record<string,number>={'hatheg-kla':336,sarnath:412.84,ulthar:17.6,baharna:18.5,olathoe:23,banof:23,'sunken-city':336}
  if(a.site in hours) clock!.hours=hours[a.site]
  // What must have happened on the way: the plain has woken, the night is walking.
  if(a.site==='sentinels') {
    clock!.hours=a.id==='sentinels-walking'?23:10
    sim.velocity.z=-55
    sim.rush=20
    for(let i=0;i<110;i++) events.emit('tick',{seconds:.08,clock:clock!})
  }
  const aim=()=>look(Math.atan2(u-x,w-z),Math.atan2(y-v,Math.hypot(x-u,z-w))-.081)
  aim()
  // The earth rises only for one who has walked to the crest and seen the cats come.
  if(a.id==='moon-earthrise') {
    sim.mode='walk'
    for(let i=0;i<220;i++) events.emit('tick',{seconds:.08,clock:clock!})
    aim()
  }
  const until=performance.now()+4400
  while(!ui!.audio.narration.current && performance.now()<until) {
    await new Promise(done=>setTimeout(done,60))
    draw(0)
  }
  return {playing:ui!.playing,eye:window.dreamlands.eye.toArray(),current:ui!.audio.narration.current?.id,share:ui!.sight.visibleShare(a.site,a.mesh),audio:ui!.audio.ctx.state}
}

const arrivals:Arrival[]=[]
for(const site of await Promise.all(siteIds.filter(s=>!s.startsWith('_')).map(readSite))) {
  for(const {owner,id,trigger} of sources) {
    if(!site.owns[owner] || process.argv.length>2&&!process.argv.includes(id)) continue
    // Both are spoken in the audience itself, which begins only for one who walks the halls.
    // tools/verify/kadath/walk.ts plays them.
    if(owner==='kadath' && (id==='kadath-herald'||id==='kadath-arch-dreamer')) continue
    const view=site.views.find(v=>v.name===trigger.view)
    const eye=localToFrame(site,view?.eye ?? site.anchors[trigger.anchor!].position)
    const target=view?localToFrame(site,view.target):site.origin
    arrivals.push({id,frame:site.frame,eye,target,mesh:view?.reveal!.target??'',site:site.id,share:view?.reveal!.minShare??0})
  }
}
const root=process.cwd()
const files=await bundle(root,'index.html',scratch+'/reveals')
const failures:unknown[]=[]
// Three small jobs at a time: the node's queue is shared.
let next=0
await Promise.all([0,1,2].map(async()=>{
  while(next<arrivals.length) {
    const some=arrivals.slice(next,next+=6)
    const found=await batch('Narration at landmarks',files,{width:800,height:450,anywhere:true,timeoutSeconds:420},some.flatMap(a=>[
      {do:'goto',path:'index.html?arrival='+a.id},
      {do:'wait',expression:'window.__READY__ === true',timeoutMs:90000},
      {do:'eval',expression:'window.requestAnimationFrame=()=>0;true'},
      {do:'key',action:'press',code:'Enter'},
      {do:'eval',expression:text(confirm,a)},
    ])).catch((e:Error)=>e)
    if(found instanceof Error) {
      // One page that never answers takes its batch with it, not the others.
      console.log(some.map(a=>a.id).join(' '),found.message)
      failures.push(...some.map(a=>a.id))
      continue
    }
    for(const a of some) {
      const group=found.results.splice(0,5), result=group[4].value
      console.log(a.id,result)
      if(result.current!==a.id || result.share<a.share || result.audio!=='running') failures.push(a.id)
      failures.push(...group.flatMap(r=>r.console??[]).filter(m=>['error','pageerror'].includes(m.type)))
    }
  }
}))

// The chart is opened after every passage, those on a way and in the audience too.
async function atlas() {
  const {state,ui,draw}=window.dreamlands
  const bad:string[]=[]
  const wait=async(done:()=>unknown)=>{ for(let i=0;i<200&&!done();i++) { await new Promise(r=>setTimeout(r,20)); draw(0) } return done() }
  const press=()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyM'}))
  for(const p of ui!.audio.library.passages) {
    state.heard.clear()
    state.heard.add(p.id)
    try {
      press()
      const page=await wait(()=>document.querySelector<HTMLElement>('#chart[data-ready]'))
      if(!page) { bad.push(p.id+' did not open'); continue }
      // It is under its place's pin, or among the memories of places off this sheet.
      const sheets=[...document.querySelectorAll<HTMLElement>('#chart nav [data-sheet]')].map(b=>b.dataset.sheet)
      let found=false
      for(const sheet of [undefined,...sheets]) {
        if(sheet) document.querySelector<HTMLElement>('#chart [data-sheet="'+sheet+'"]')!.click()
        for(const b of [...document.querySelectorAll<HTMLElement>('#chart .pin,#chart [data-echo]')]) {
          b.click()
          found=!!document.querySelector('#chart [data-play="'+p.id+'"]')
          if(found) break
        }
        if(found) break
      }
      if(!found) bad.push(p.id+' not on the chart')
    } catch(e) { bad.push(p.id+' '+(e as Error).message) }
    press()
    await wait(()=>!document.querySelector('#chart'))
  }
  return {count:ui!.audio.library.passages.length,bad}
}
if(process.argv.length<=2) {
  const {results}=await batch('The chart after every passage',files,{width:800,height:450,anywhere:true,timeoutSeconds:600},[
    {do:'goto',path:'index.html?chart'},
    {do:'wait',expression:'window.__READY__ === true',timeoutMs:90000},
    {do:'key',action:'press',code:'Enter'},
    {do:'eval',expression:text(atlas)},
  ])
  const shown=results[3].value
  console.log('chart',shown)
  failures.push(...shown.bad,...results.flatMap(r=>r.console??[]).filter(m=>['error','pageerror'].includes(m.type)))
}
assert.deepEqual(failures,[])
