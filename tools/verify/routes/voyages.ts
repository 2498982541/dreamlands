import assert from 'node:assert/strict'
import { once } from 'node:events'
import { isMainThread, parentPort, Worker } from 'node:worker_threads'
import { heavy } from '../../heavy.ts'
import { docks } from '../../../src/terrain/decks.ts'
import { drowned } from '../../../src/travel/navigation.ts'
import type { Simulation } from '../../../src/travel/simulation.ts'
import { start, step, terrain } from './slice.ts'

// The crew brings a ship from every harbour to every other over the finished world, with the
// swell running and with whatever ships the voyage before has shifted from their berths.
const ids=[...docks.keys()]
let legs=0, dives=0
const misses:{to:string;from:string;promised:number;sailed:number;off:number}[]=[]
function accurate() {
  const worst=misses.toSorted((a,b)=>Math.abs(b.off)-Math.abs(a.off))
  console.log('chart times',misses.length,'worst',worst.slice(0,8).map(m=>`${m.from}>${m.to} ${m.promised}/${m.sailed}`).join(' '),
    'over 10%',worst.filter(m=>Math.abs(m.off)>.1).length)
  assert.ok(Math.abs(worst[0].off)<=.1,'chart time off by '+Math.round(worst[0].off*100)+'% to '+worst[0].to)
}
function sail(sim:Simulation,to:string) {
  const from=sim.position.clone()
  // What the chart promises for this order.
  const promised=sim.destinations(new Set()).find(d=>d.id===to && !d.passage)!.seconds
  const ordered=sim.time
  step(sim,{harbour:to})
  assert.equal(sim.harbour,to,'no course to '+to)
  let dive=0, still=0
  for(let i=1;sim.harbour;i++) {
    const {x,z}=sim.position
    terrain.waveTime.value=sim.time
    step(sim)
    still=Math.hypot(sim.position.x-x,sim.position.z-z)<.01 ? still+1 : 0
    const at=()=>`${to} from ${from.toArray().map(Math.round)}, now at ${sim.position.toArray().map(Math.round)}`
    assert.ok(still<480,'aground on the way to '+at())
    assert.ok(i<60*3000,'lost on the way to '+at())
    if(sim.position.distanceTo(drowned)<20) {
      const path=sim.interaction()
      if(path?.kind==='passage' && path.route.mode==='dive') dive+=1/60
    }
  }
  const dock=docks.get(to)!, {socket}=sim.vehicle!.home!==to && dock.visitor || dock.home
  const ship=sim.vehicle!.position
  assert.ok(Math.hypot(ship.x-socket[0],ship.z-socket[2])<.2,'missed the berth of '+to)
  // The prompt over the drowned city must last long enough to be read.
  assert.ok(!dive || dive>4,'passed the drowned city too fast')
  const sailed=sim.time-ordered
  misses.push({to,from:from.toArray().map(Math.round).join(),promised:Math.round(promised),sailed:Math.round(sailed),off:promised/sailed-1})
  legs++
  if(dive) dives++
}
function board(id:string) {
  const sim=start(docks.get(id)!.home.shore)
  step(sim,{act:true},55)
  assert.equal(sim.vehicle!.home,id)
  return sim
}

if(isMainThread) {
  using _slot=await heavy()
  const [other]=await Promise.all([once(new Worker(new URL(import.meta.url)),'message'),rounds(0)])
  const black=board('dylath-leen')
  assert.equal(black.vehicle!.kind,'black')
  for(const id of ids) if(id!=='dylath-leen') sail(black,id)
  dives+=other[0].dives
  assert.ok(dives)
  accurate()
  console.log(legs+other[0].legs,'voyages,',dives,'of them over the drowned city')
} else {
  await rounds(1)
  accurate()
  parentPort!.postMessage({legs,dives})
}

async function rounds(half:number) {
  for(const [i,a] of ids.entries()) if(i%2===half) {
    const ship=board(a)
    for(const b of ids.slice(i+1)) { sail(ship,b); sail(ship,a) }
    console.log(a,'to',ids.length-1-i,'harbours and back')
  }
}
