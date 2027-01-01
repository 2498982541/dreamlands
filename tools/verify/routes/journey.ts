import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { EventBus } from '../../../src/core/events.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { newGame } from '../../../src/core/save.ts'
import { court, origin as kadath } from '../../../src/regions/kadath/plan.ts'
import { onPath, open, origin as wood } from '../../../src/regions/enchanted-wood/plan.ts'
import { plus } from '../../../src/routes/path.ts'
import { offset, seam, stair } from '../../../src/routes/threshold/way.ts'
import { docks } from '../../../src/terrain/decks.ts'
import { road } from '../../../src/terrain/lines.ts'
import { Contact } from '../../../src/travel/collision.ts'
import { Controls, pace, Simulation } from '../../../src/travel/simulation.ts'
import { rigs } from '../../../src/travel/vehicles.ts'
import paths from '../../../content/world/roads.json' with { type: 'json' }
import { harbours } from './harbours.ts'
import { boarding } from './boarding.ts'
import { find,terrain,solids,residence } from './slice.ts'
import { gangway } from '../../../src/vehicles/galley.ts'

import { site as onyx } from '../../../src/regions/onyx-path/site.ts'
import { ledge, desert } from './ledge.ts'
import { gate as urg, origin, point } from '../../../src/regions/onyx-path/track.ts'
import { frameToLocal, localToFrame } from '../../../src/core/coordinates.ts'
await boarding()
const gate = find('deeper-slumber')
const settings = newGame('threshold',{ position:gate,forward:[0,0,-1],up:[0,1,0] }).settings
for (const {id,home,visitor,anchorage,x,z,dx,dz,yaw} of docks.values()) {
  const contact = new Contact(terrain,solids)
  for (const {socket,channel} of [home,visitor ?? {socket:anchorage,channel:[]}]) for (const kind of ['galley','black'] as const) {
    const {hull}=gangway(kind)
    const position=new Vector3(...socket), velocity=new Vector3(-dx,0,-dz)
    position.y=terrain.water('surface',position.x,position.z)!.level
    contact.sail(position,velocity,1/60,yaw,yaw,hull)
    assert.ok(velocity.lengthSq()>0,id+' blocked '+kind+' berth '+socket)
    // Sweep the full channel both ways, including the lateral leg between the moles.
    for (const mark of [...channel,...channel.slice(0,-1).reverse(),socket]) {
      velocity.set(...mark).sub(position).y=0
      contact.sail(position,velocity,1,yaw,yaw,hull)
      assert.ok(Math.hypot(mark[0]-position.x,mark[2]-position.z)<.001,id+' blocked '+kind+' channel to '+mark)
    }
  }
  const walk = new Simulation({ find,contact,residence,events:new EventBus(),routes:[] },settings,'surface',home.shore)
  const c = new Controls(), p = walk.position
  c.right = dx
  c.forward = -dz
  c.sprint = true
  const shore = id==='ilek-vad' ? 388 : id==='lelag-leng' ? 228 : id==='nameless-rock' ? 64 : 73
  for (let i=0; Math.hypot(p.x-x,p.z-z)<shore; i++) {
    walk.step(c)
    assert.ok(i<4000 && contact.grounded && walk.mode==='run',id+' quay impassable '+p.toArray()+' at '+i+' '+walk.mode)
  }
  // The high quays replace the bed with paving. The pier itself must have ended.
  const bed=terrain.sample('surface',p.x,p.z)
  const landing=Math.max(bed.excluded ? -Infinity : bed.height, contact.floor('surface',p,.4,.4))
  assert.ok(Math.abs(landing-p.y)<.025,id+' short of shore '+p.toArray())
}
console.log(docks.size,'ports, both hulls clear through the channels and walkable to shore')
const contact = new Contact(terrain,solids)
const sim = new Simulation({
  find,contact,events:new EventBus(),routes:[],
  residence,
},settings,'threshold',gate)
const c = new Controls(), p = sim.position
const signals:string[]=[]
sim.world.events.on('event',e=>signals.push(e.name))
const times: Record<string,number> = {}
let adrift = 0, start = 0, ticks = 0, minDepth = Infinity, maxGrade = 0
const before = performance.now()
function mark(name: string) {
  times[name] = +(sim.time-start).toFixed(2)
  start = sim.time
  console.log(name,times[name],'s',p.toArray().map(Math.round))
}
function step(n=1) {
  for (let i=0; i<n; i++) {
    sim.step(c)
    ticks++
    assert.notEqual(sim.mode,'waking')
    if (sim.authority!=='player') continue
    const g = contact.ground(sim.frame,p)
    if (sim.mode==='aboard') {
      const keel = sim.vehicle!.position
      const w = terrain.water(sim.frame,keel.x,keel.z)!
      minDepth = Math.min(minDepth,w.depth)
      // Where a river's flat surface meets the swell the level steps a little.
      assert.ok(w.depth>=1.25 && Math.abs(p.y-w.level-sim.vehicle!.seat)<.25)
    } else if (sim.mode==='flying') {
      assert.ok(p.y>=g.height+rigs.shantak.seat-.001)
    } else {
      const lift=sim.vehicle?.seat ?? 0
      if(g.hasGround && !g.excluded && Math.abs(p.y-lift-g.height)<.025) {
        maxGrade=Math.max(maxGrade,Math.acos(g.normal[1])*180/Math.PI)
        continue
      }
      // On authored slopes the capsule rests one radius along the normal.
      // Beside a kerb the nearest face is the kerb, so the floor below is asked first.
      const feet=p.clone().setY(p.y-lift)
      const supported=Math.abs(contact.floor(sim.frame,feet,.5,.5)-feet.y)<.35 || contact.solids.some(s=>{
        const heel=new Vector3(...frameToLocal(s,[p.x,p.y-lift+.31,p.z]))
        return s.colliders.some(b=>{
          const hit=b.closestPointToPoint(heel,undefined,0,.335)
          return hit && hit.point.y<heel.y-.19 && Math.abs(hit.distance-.31)<.025
        })
      })
      // A step up a kerb is off both for an instant.
      adrift=supported ? 0 : adrift+1
      assert.ok(adrift<6,'lost footing '+p.toArray()+' bed '+g.height)
    }
  }
}
function go([x,y,z]: Vec3,stop=true) {
  const target = new Vector3(x,y,z)
  let last = Infinity, stuck = 0
  while (true) {
    const dx = x-p.x, dz = z-p.z, dy = sim.mode==='flying' ? y-p.y : 0
    const d = Math.hypot(dx,dy,dz)
    if (d<(stop ? .33 : 2.2)) break
    stuck = d>=last-.001 ? stuck+1 : 0
    assert.ok(stuck<180,'impassable '+p.toArray()+' towards '+target.toArray())
    last = d
    const speed = sim.mode==='flying' ? 55 : sim.vehicle ? 14 : pace.run
    const f = Math.min(1,Math.sqrt((sim.mode==='flying' ? 42 : 22)*d)/speed)/d
    c.right = dx*f
    c.forward = -dz*f
    c.rise = dy*f
    c.sprint = true
    step()
  }
  c.forward = c.right = c.rise = 0
  if (stop) step(30)
}
function follow(points: number[],reverse=false) {
  const path = road(points)
  for (let i=0; i<path.length; i+=2) {
    const k = reverse ? path.length-2-i : i
    go([(path[k]-1000)*16,0,(path[k+1]-719)*16],false)
  }
}
function act(mode: string) {
  c.act = true
  step(55)
  assert.equal(sim.mode,mode)
}
c.depart = true
go([0,0,314],false)
for (let s=2; s<stair.length; s+=2) {
  const { p:q,d } = stair.along(s)
  if (sim.frame==='surface') q.add(offset)
  go(q.toArray(),false)
  if (s===seam) {
    c.forward = -d.z
    c.right = d.x
    while (sim.frame==='threshold') step()
  }
}
assert.equal(sim.frame,'surface')
mark('Gate to Enchanted Wood')
for (let s=2; s<open; s+=3) {
  const q = onPath(s)
  go([q.x+wood[0],0,q.z+wood[2]],false)
}
follow(paths['Old bridge'],true)
go(find('ulthar'))
mark('Wood to Ulthar')
follow(paths['Skai road'].slice(2))
go(find('dylath-leen'))
mark('Skai road')
const port = docks.get('dylath-leen')!
go(port.home.shore)
act('aboard')
mark('Embark')
for (const id of ['baharna','celephais','inganok']) {
  c.harbour = id
  const dock=docks.get(id)!
  for(let t=0;sim.harbour || !t;t++) {
    // A second order between the moles still needs the seaward leg.
    if (id==='inganok' && t===660) c.harbour=id
    assert.ok(t<60000,'stranded on the way to '+id+' '+p.toArray())
    step()
  }
  const [x,,z]=(dock.visitor ?? dock.home).socket
  const keel=sim.vehicle!.position
  assert.ok(Math.hypot(x-keel.x,z-keel.z)<1)
  mark('Sail to '+id)
}
act('run')
go(docks.get('inganok')!.point(68))
go(sim.vehicles.find(v => v.home==='inganok' && v.kind==='yak')!.position.toArray())
act('mounted')
go(find('inganok'))
go(find('urg'),false)
for(let z=urg-4;z>0;z-=4) go(localToFrame(onyx,point(z)),false)
go(localToFrame(onyx,point(-.5)))
step(64)
assert.deepEqual(signals.slice(-5),['mounted','leading','balk','cry','bolt'])
mark('Yak to quarry')
for(const q of ledge) if(q[2]<origin[2]-1) go(q,false)
go(find('rock-desert'))
for (const q of desert) go(q)
mark('Ledge and desert to the cairn')
act('flying')
go([-240,2070,-7440])
go([-240,2700,-7264])
mark('Shantak over Sentinels')
go([2800,5100,-10380])
go(plus(kadath,0,court+rigs.shantak.seat,560))
mark('Land on Kadath')
act('run')
assert.ok(Math.abs(p.y-kadath[1]-court)<.1)
const seconds = (a:string,b:string) => new Vector3(...find(a)).distanceTo(new Vector3(...find(b)))/pace.flying
// 方案 §2 gives two intervals (use their midpoints) and two approximate times.
const comparison = [
  { journey:'Skai road',seconds:times['Skai road'],target:225 },
  // The client wanted the open sea crossed at twice the speed.
  { journey:'Celephais–Inganok',seconds:times['Sail to inganok'],target:230 },
  { journey:'Celephais–Sentinels straight flight',seconds:seconds('celephais','sentinels'),target:180 },
  { journey:'32 km flight',seconds:32000/pace.free,target:570 },
]
const ms = (performance.now()-before)/ticks
console.table(comparison)
console.log({ticks,minDepth,maxGrade,ms})
for (const { journey,seconds,target } of comparison)
  assert.ok(Math.abs(seconds-target)<=target*.1,journey+' '+seconds+' s outside ±10% of '+target+' s')
assert.ok(ms<=1.5)
harbours()
mkdirSync('build/shots/travel',{ recursive:true })
writeFileSync('build/shots/travel/journey.json',JSON.stringify({ times,comparison,ticks,minDepth,maxGrade,ms },null,2))
