// By computation over the finished world: where place names are given, and where free flight sets
// the traveller down. `--table` also lists every overlap, announcement and perch.
import assert from 'node:assert/strict'
import { globSync } from 'node:fs'
import { PerspectiveCamera, Vector3 } from 'three'
import { heavy } from '../../heavy.ts'
import { readSite, siteIds } from '../../bake/sites.ts'
import { bakedTerrain } from '../../world/runtime.ts'
import authored from '../../../content/world/placements.json' with { type: 'json' }
import { EventBus } from '../../../src/core/events.ts'
import { frames, type FrameId, type Vec3 } from '../../../src/core/frames.ts'
import { random } from '../../../src/core/random.ts'
import { newGame } from '../../../src/core/save.ts'
import { landmarks, type Placements } from '../../../src/routes/places.ts'
import { Chase } from '../../../src/travel/camera.ts'
import { Contact } from '../../../src/travel/collision.ts'
import { perch } from '../../../src/travel/perch.ts'
import { Controls, Simulation } from '../../../src/travel/simulation.ts'
import { placeAt, visitAreas, visits, type Area } from '../../../src/travel/visits.ts'
import { places } from '../world/fields.ts'
import { solid } from '../world/solid.ts'
import { grounds } from './grounds.ts'
import { walkRoute } from './route.ts'
import type { Passage } from '../../../src/routes/path.ts'

using _slot=await heavy()
const table=process.argv.includes('--table')
const sites=(await Promise.all(siteIds.filter(id=>!id.startsWith('_')).map(readSite))).map(s=>solid(s))
grounds(sites)
const terrain=bakedTerrain('build/assets/world',sites.filter(s=>s.terrain).map(s=>s.id))
const find=landmarks(sites,authored as unknown as Placements,places)
const areas=visitAreas(find,sites,places)
const world=Object.assign(Object.create(terrain),{places}) as typeof terrain&{places:typeof places}
const area=(id:string)=>areas.find(a=>a.id===id)!
const ground=(frame:FrameId,p:Vector3)=>()=>terrain.sample(frame,p.x,p.z).height
const apart=(a:Area,b:Area)=>Math.hypot(a.point.x-b.point.x,a.point.z-b.point.z)

// Overlaps of the raw circles. The ground in them belongs to the place that is relatively nearer.
const overlaps=areas.flatMap((a,i)=>areas.slice(i+1).filter(b=>a.frame===b.frame && apart(a,b)<a.reach+b.reach)
  .map(b=>`${a.id} ${Math.round(a.reach)} + ${b.id} ${Math.round(b.reach)}, ${Math.round(apart(a,b))} m apart`))
const waysides=sites.filter(s=>s.id.startsWith('wayside-'))
assert.equal(waysides.length,24)
const roadside=waysides.flatMap(w=>areas.filter(a=>a.frame===w.frame &&
  Math.hypot(w.origin[0]-a.point.x,w.origin[2]-a.point.z)<a.reach).map(a=>w.id+' on the ground of '+a.id))
console.log(areas.length,'places,',overlaps.length,'overlapping pairs split;',roadside.length,'waysides inside a place')
if(table) console.log([...overlaps,...roadside].join('\n'))
// No place loses its own middle to a neighbour.
const robbed=areas.filter(a=>placeAt(areas,a.frame,a.point,ground(a.frame,a.point))!==a).map(a=>a.id)
assert.deepEqual(robbed,[],'places whose own anchor names something else')

// Straight from one place to the other: what is named, and how far from where it was set out.
function line(from:string,to:string) {
  const a=area(from),b=area(to),p=new Vector3(),named:string[]=[]
  let held:Area|undefined
  for(let d=0,length=apart(a,b);d<=length;d+=2) {
    p.lerpVectors(a.point,b.point,d/length)
    p.y=Math.max(terrain.sample(a.frame,p.x,p.z).height,terrain.water(a.frame,p.x,p.z)?.level??-Infinity)
    const next=placeAt(areas,a.frame,p,ground(a.frame,p),held)
    if(next!==held) named.push((next?.id??'—')+' '+d)
    held=next
  }
  console.log(from,'→',to+':',named.join(', '))
  return named.map(n=>n.split(' ')[0])
}
assert.deepEqual(line('nir','ulthar'),['nir','—','ulthar'])
assert.deepEqual(line('ulthar','hatheg'),['ulthar','—','hatheg'])
line('celephais','mt-aran')
line('enchanted-wood','thran')
line('enchanted-wood','ulthar')
line('baharna','ngranek')
for(const id of ['nir','celephais','enchanted-wood','baharna','ngranek']) assert.ok(area(id).reach>0)
for(const site of sites.filter(s=>s.id==='celephais-gardens')) {
  const p=new Vector3(site.origin[0],site.origin[1],site.origin[2])
  assert.equal(placeAt(areas,'surface',p,ground('surface',p))?.id,'celephais','the gardens are part of the city')
}

// The rule, watched over a walk: one name at a time, and none while still within the last place.
function watch(sim:Simulation,events:EventBus,who:string,given:(id:string)=>void) {
  let named:Area|undefined,last:Area|undefined
  const count={overlap:0,again:0}
  let left=-1e9
  events.on('event',({site,name})=>{
    if(name==='leave') { assert.equal(named?.id,site); last=named; named=undefined; left=sim.time }
    if(name!=='enter') return
    assert.equal(named,undefined,`${who}: ${site} named inside another place`)
    named=area(site)
    given(site)
    if(last===named && sim.time-left<3) count.again++
    if(!last || last===named || last.frame!==sim.frame) return
    const height=ground(sim.frame,sim.position)
    const old=last.score(sim.position,height)
    if(old<Infinity) {
      count.overlap++
      assert.ok(named.score(sim.position,height)<=old,`${who}: ${site} named while still in ${last.id}`)
    }
  })
  return count
}

function flyer(frame:FrameId,position:Vec3,contact:Contact,events:EventBus) {
  const state=newGame(frame,{position,forward:[0,0,-1],up:[0,1,0]})
  state.settings.travel.free=true
  const sim=new Simulation({routes:[],find,events,contact,residence:{pin:()=>()=>{},collisionReady:()=>true}},
    state.settings,frame,position)
  return {sim,state}
}

// The whole trip from the Gate to waking.
{
  const passages:Passage[]=[]
  for(const file of globSync('src/routes/*/route.ts')) passages.push((await import('../../../'+file)).route)
  const routes=passages.map(r=>({...r,...r.fit(find,terrain)}))
  const events=new EventBus()
  const state=newGame('threshold',{position:find('deeper-slumber'),forward:[0,0,-1],up:[0,1,0]})
  const sim=new Simulation({routes,find,events,contact:new Contact(terrain,sites),residence:{pin:()=>()=>{},collisionReady:()=>true}},
    state.settings,'threshold',state.pose.position)
  const track=visits(state,events,find,sites,world)
  sim.world.visit=track
  sim.yaw=sim.facing=Math.PI
  let leg='Gate'
  const told:string[]=[]
  const count=watch(sim,events,'whole trip',id=>told.push(`${leg} ${id}`))
  track(sim.frame,sim.position,0)
  walkRoute(sim,name=>{leg=name})
  console.log('whole trip,',Math.round(sim.time/60),'min:',told.length,'announcements,',count.overlap,'across a split boundary,',
    count.again,'repeated within 3 s, never two at once')
  console.log(told.join(' | '))
}

// Forty tours by free flight, skimming the land from place to neighbouring place.
const r=random('arrival-tours')
const roamed=areas.filter(a=>a.frame!=='threshold' && areas.filter(b=>b.frame===a.frame).length>1)
const heard=new Set<string>()
let announcements=0,minutes=0,lifts=0
const counts:ReturnType<typeof watch>[]=[]
for(let tour=0;tour<40;tour++) {
  let here=roamed[Math.floor(r()*roamed.length)]
  const events=new EventBus(),contact=new Contact(terrain,sites)
  const start=here.point.toArray()
  start[1]=Math.max(start[1],terrain.sample(here.frame,start[0],start[2]).height)+12
  const {sim,state}=flyer(here.frame,start,contact,events)
  const track=visits(state,events,find,sites,world)
  const p=sim.position,log:string[]=[]
  let tick=0
  const count=watch(sim,events,'tour '+tour,site=>{ announcements++; heard.add(site); log.push(site) })
  counts.push(count)
  sim.world.visit=track
  const c=new Controls(),seen=new Set([here])
  for(let hop=0;hop<4;hop++) {
    const next=roamed.filter(a=>a.frame===here.frame && !seen.has(a))
      .sort((a,b)=>apart(here,a)-apart(here,b))[Math.floor(r()*6)]
    if(!next) break
    seen.add(next)
    let best=apart(here,next),stalled=0,climb=0
    for(;;tick++) {
      const dx=next.point.x-p.x,dz=next.point.z-p.z,d=Math.hypot(dx,dz)
      if(d<40) break
      sim.yaw=Math.atan2(-dx,-dz)
      sim.pitch=0
      const over=(k:number)=>terrain.sample(sim.frame,p.x+dx/d*k,p.z+dz/d*k).height
      const level=Math.max(over(0),over(60),terrain.water(sim.frame,p.x,p.z)?.level??-Infinity)+12+climb
      c.rise=Math.max(-1,Math.min(1,(level-p.y)/6))
      c.forward=Math.max(.15,Math.min(1,d/200))
      sim.step(c)
      // Wedged under a crag: the tour is set over it, its way is not what is tested here.
      if(d<best-1) { best=d; stalled=0; climb=Math.max(0,climb-2) }
      else if(++stalled>180) {
        climb+=120
        stalled=0
        lifts++
        p.y+=120
      }
      assert.ok(climb<2400,`tour ${tour} cannot get from ${here.id} to ${next.id}`)
    }
    here=next
  }
  minutes+=tick/3600
  if(table) console.log('tour',tour,log.join(' '))
}
console.log('40 tours,',Math.round(minutes),'min of flight,',announcements,'announcements of',heard.size,'places;',
  counts.reduce((n,c)=>n+c.overlap,0),'across a split boundary,',counts.reduce((n,c)=>n+c.again,0),'repeated within 3 s, never two at once;',lifts,'times set over an obstacle')

// Every place of the chart, by the same function the game uses.
const camera=new PerspectiveCamera(),eye=new Vector3(),failures:string[]=[]
for(const a of areas) {
  if(a.id==='bronze-gate') continue
  const site=sites.find(s=>a.id in s.owns)
  const to=perch(a,site,terrain)
  const contact=new Contact(terrain,sites),events=new EventBus()
  const {sim,state}=flyer(to.frame,to.position,contact,events)
  const track=visits(state,events,find,sites,world)
  sim.world.visit=track
  sim.relocate(to.frame,to.position,to.yaw,to.pitch)
  track.arrive(a.id,sim.frame,sim.position)
  const chase=new Chase([]),c=new Controls()
  chase.step(sim,false)
  for(let i=0;i<90;i++) { sim.step(c); chase.step(sim,false) }
  chase.apply(sim,camera,eye)
  const wrong=(why:string)=>failures.push(a.id+' '+why)
  if(sim.mode!=='free' || sim.frame!==a.frame) wrong('left flight: '+sim.mode+' '+sim.frame)
  // Beyond the nightfall a flight drifts a few metres on its own.
  if(sim.position.distanceTo(new Vector3(...to.position))>8) wrong('pushed '+Math.round(sim.position.distanceTo(new Vector3(...to.position)))+' m')
  for(const [who,q] of [['traveller',sim.position],['camera',eye]] as const) {
    const level=terrain.water(sim.frame,q.x,q.z)?.level??-Infinity
    const land=terrain.sample(sim.frame,q.x,q.z)
    if(a.frame!=='threshold' && (q.y<level || land.hasGround && !land.excluded && q.y<land.height)) wrong(who+' below ground or water')
    if(!contact.clear(sim.frame,q.clone().setY(q.y-(who==='camera'?1:0)))) wrong(who+' inside something')
    if(q.y<=frames[a.frame].bounds[0] || q.y>=frames[a.frame].bounds[1]) wrong(who+' out of the frame')
  }
  // Sight: something of the place, from its foot to well above it, shows over land and walls.
  const base=Math.max(a.point.y,terrain.sample(a.frame,a.point.x,a.point.z).height,terrain.water(a.frame,a.point.x,a.point.z)?.level??-Infinity)
  const marks=a.frame==='threshold' ? [a.point] : [4,16,48,120].flatMap(h=>[-.5,0,.5].map(k=>
    new Vector3(a.point.x+k*Math.min(a.reach,120),base+h,a.point.z)))
  const q=new Vector3()
  const visible=marks.filter(mark=>{
    for(let i=1;i<40 && a.frame!=='threshold';i++) {
      q.lerpVectors(eye,mark,i/40)
      const g=terrain.sample(a.frame,q.x,q.z)
      if(g.hasGround && !g.excluded && q.y<g.height) return false
    }
    // Walls of the place itself count as seeing it.
    const near=Math.max(0,1-Math.min(a.reach,150)/eye.distanceTo(mark))
    return !contact.occluded(a.frame,eye,q.lerpVectors(eye,mark,near))
  }).length
  if(!visible) wrong('not seen')
  if(!state.visited.has(a.id)) wrong('not counted as reached')
  if(table) console.log('perch',a.id,to.position.map(Math.round).join(),'camera',eye.toArray().map(Math.round).join(),'sees',visible+'/'+marks.length)
}
console.log(areas.length-1,'places flown to,',failures.length,'faults',failures.join('; '))
assert.equal(failures.length,0)
