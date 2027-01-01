import { names } from '../../../src/regions/celephais/plan.ts'
import { docks } from '../../../src/terrain/decks.ts'
import { Controls,dt } from '../../../src/travel/simulation.ts'
import { ready } from './capture.ts'
import { embark,requireTravel } from './run.ts'

// The browser probes pause requestAnimationFrame. Advance the same camera, terrain
// window and upload queue as a normal frame before measuring or moving a carrier.
export async function prepare(sites:string[]=[]) {
  const {game,graph,eye}=window.dreamlands
  const {sim,chase,terrain,stream}=game!
  chase.step(sim,true)
  game!.reset()
  game!.advance(0)
  game!.prepare()
  let ready=false
  // A named place may still be on its way without being near enough for stream.ready().
  const named=sites.map(id=>stream.entries.find(e=>e.site.id===id)!.stream.pending)
  const job=Promise.all([stream.ready(),...named,terrain.pages.move(sim.frame,eye.x,eye.z)]).finally(()=>{ready=true})
  while (!ready) {
    await new Promise(resolve=>setTimeout(resolve,0))
    requireTravel(graph.gpu.queue.drain()<=2000000,'upload budget')
  }
  await job
  game!.prepare()
  for (const id of sites) {
    const entry=stream.entries.find(e=>e.site.id===id)!.stream
    requireTravel(entry.state==='active' && entry.collisionReady && entry.root.visible &&
      entry.colliders.length===entry.manifest.colliders.length,id+' not ready')
  }
}

export async function stopOnStair() {
  const { game,state,eye,viewpoint } = window.dreamlands
  const { sim,advance } = game!
  const c = new Controls()
  sim.wake()
  state.settings.travel.free = false
  // Waking waits for the gate to stream in, and only frames bring it.
  for (let i=0; sim.mode==='waking'; i++) {
    requireTravel(i<400,'Gate not ready')
    sim.step(c)
    if (!sim.world.residence.collisionReady('deeper-slumber')) await prepare()
  }
  sim.frame = 'surface'
  const horse = sim.vehicles[0]
  const home = horse.position.clone()
  sim.position.copy(home)
  await prepare()
  c.act = true
  c.forward = 1
  for (let i=0; i<220; i++) sim.step(c)
  c.forward = 0
  c.act = true
  for (let i=0; i<60; i++) sim.step(c)
  requireTravel(sim.mode==='walk' && horse.position.distanceTo(home)>25,'horse never moved')
  sim.wake()
  for (let i=0; i<61; i++) sim.step(c)
  const stair = sim.world.routes.find(r => r.id==='koth')!
  embark(sim,stair,false)
  await ready()
  c.forward = 1
  for (let i=0; i<720; i++) sim.step(c)
  c.forward = 0
  for (let i=0; i<60; i++) sim.step(c)
  requireTravel(sim.journey!.speed===0 && sim.journey!.distance>30,'stair did not stop')
  await prepare()
  const time = sim.time
  advance(120)
  requireTravel(Math.abs(sim.time-time-5*dt)<1e-8,'unbounded catch-up')
  const point = viewpoint()
  advance(dt)
  const first = eye.clone()
  advance(dt/2)
  const mid = eye.clone()
  advance(dt/2)
  requireTravel(!first.equals(eye) && mid.distanceTo(first.lerp(eye,.5))<1e-7,'uninterpolated camera')
  requireTravel(viewpoint()===point && viewpoint().eye===point.eye,'allocated viewpoint')
  advance(dt*.75)
  document.dispatchEvent(new Event('visibilitychange'))
  // The frame's own time still passes for the picture; what must be gone is the unfinished step.
  const still=sim.time
  advance(dt*.5)
  requireTravel(sim.time===still,'retained hidden remainder')
  return { horse:horse.position.toArray(),position:sim.position.toArray(),metres:sim.journey!.distance }
}

export async function crew() {
  const { game,state } = window.dreamlands
  const { sim } = game!
  sim.frame = 'surface'
  state.settings.travel.free = false
  const ship = sim.vehicles.find(v => v.home==='celephais' && v.kind==='galley')!
  const start = ship.position.clone()
  sim.position.set(...docks.get('celephais')!.home.shore)
  await prepare(names)
  const c = new Controls()
  c.act = true
  for (let i=0; i<60; i++) sim.step(c)
  requireTravel(sim.mode==='aboard','no galley')
  c.harbour = 'inganok'
  sim.step(c)
  requireTravel(ship.position.x===start.x && ship.position.z===start.z,'planned on frame loop')
  const deadline = performance.now()+10000
  let ticks = 0
  while (sim.harbour && ticks<320/dt) {
    // Only the planning is on the clock: later the ship may stand still for a moment at any point.
    if (!sim.snapshot().course) {
      requireTravel(performance.now()<deadline,'crew planning timeout')
      await new Promise(resolve => setTimeout(resolve,10))
    }
    sim.step(c)
    game!.chase.step(sim,false)
    if (ticks%60===59) await prepare()
    ticks++
  }
  const [x,,z] = docks.get('inganok')!.home.socket
  const error = Math.hypot(x-ship.position.x,z-ship.position.z)
  requireTravel(!sim.harbour && error<1,'crew missed Inganok '+ship.position.toArray()+' after '+ticks+' ticks')
  c.act = true
  for (let i=0; i<60; i++) sim.step(c)
  requireTravel(!sim.vehicle,'could not disembark')
  return { ticks,error }
}
