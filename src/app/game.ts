import { Vector3, type PerspectiveCamera, type Scene } from 'three'
import { localToFrame } from '../core/coordinates.ts'
import type { EventBus } from '../core/events.ts'
import type { SiteDef } from '../core/site.ts'
import type { SaveState } from '../core/save.ts'
import type { FrameGraph } from '../render/graph.ts'
import { landmarks } from '../routes/places.ts'
import { placements, routes, sites } from '../stream/registry.ts'
import { openWorld } from '../stream/world.ts'
import type { Player, Recorder } from '../travel/benchmark.ts'
import { Chase } from '../travel/camera.ts'
import { Contact } from '../travel/collision.ts'
import { Simulation, dt } from '../travel/simulation.ts'
import { offset, seam, stair } from '../routes/threshold/way.ts'
import { programs } from './programs.ts'
import { actors } from './actors.ts'
import type { createInterface } from '../ui/index.ts'
import { presentation } from './presentation.ts'
import { RenderPose } from './pose.ts'
import { visits } from '../travel/visits.ts'
import { perch, type Perch } from '../travel/perch.ts'
import { createWorld } from '../terrain/index.ts'
import { openTerrain } from './terrain.ts'

const defs = Object.values(sites).filter(s => !s.id.startsWith('_'))
export const traveller: SiteDef = {
  id:'traveller',scene:null,owns:{},anchors:{},views:[],must:[],
  frame:'surface',zone:'ground',origin:[0,0,0],yaw:0,radius:1,
  realm:{ id:'impasto',inks:[0xffe4b3,0x11899b],paper:0xfff3cc,shadowFloor:.08 },
  light:{ name:'day',sky:true,sun:true,time:{ mode:'clock' },direct:0xffe5bc,
    ambient:0x759bd2,horizon:0x9fc5de,hazeDistance:18000 },
}
export const gate = landmarks(defs,placements)('deeper-slumber')

export async function startGame(state: SaveState,scene: Scene,graph: FrameGraph,
  camera: PerspectiveCamera,eye: Vector3,events: EventBus,fixture: string | null,interfaceReady?:ReturnType<typeof createInterface>) {
  const gpu = graph.gpu
  const selected = fixture ? [...defs,sites[fixture]] : defs
  const variants=programs(gpu,events,traveller)
  const assets = Promise.all([createWorld(graph,scene,state.pose.position,state.frame), import('../travel/dreamer.ts')])
  const stream = openWorld(selected,scene,gpu,events)
  stream.update(state.frame,new Vector3(...state.pose.position),new Vector3(),state.pose.position,gpu.quality.lodScale)
  const [terrain,{dreamer}] = await assets
  const field = openTerrain(terrain,stream,graph.uniforms.uClimate)
  const find = landmarks(selected,placements,field.terrain.places)
  const paths = Object.values(routes).map(r => ({ ...r,...r.fit(find,field.terrain) }))
  const crossing=paths.find(r=>r.id==='celephais-serannian')!
  const berth=new Vector3(...crossing.segments[0].entry.position)
  const oak=stair.along(seam).p.add(offset)
  const { residence } = stream
  const contact = new Contact(field.terrain,stream.solids)
  const sim = new Simulation({ routes:paths,find,residence,contact,events,
    schedule:job => setTimeout(job,0),
  },state.settings,state.frame,state.pose.position)
  const previous = new RenderPose(), pose = new RenderPose()
  const buildings = contact.solids.length
  const models = await actors(scene,gpu,traveller,sim,pose,dreamer(),!!state.travel && state.frame!=='threshold')
  // Route markers and unbuilt towns limit the camera, never the traveller.
  contact.cameraSolids = [...contact.solids,...field.terrain.proxies]
  contact.solids.length = buildings
  for (const r of paths) {
    stream.portal(r.from.site)
    stream.portal(r.to.site)
    for (const id of r.preload) stream.portal(id)
  }
  if (state.travel) sim.restore(state.travel)
  else {
    const f = state.pose.forward
    sim.facing = sim.yaw = Math.atan2(-f[0],-f[2])
    sim.pitch = Math.asin(f[1])
  }
  const ui=await interfaceReady
  const visit=sim.world.visit=visits(state,events,find,selected,field.terrain,ui?.book.away)
  if(ui) sim.soundings()
  const player=ui&&presentation(sim,field.terrain,selected,traveller,
    ui.audio.library.passages,ui.sight,camera,eye)
  if(ui) graph.passes.push(ui.sight.pass)
  const chase = new Chase(defs.filter(s => s.frame==='surface').flatMap(s =>
    Object.values(s.anchors).map(a => new Vector3(...localToFrame(s,a.position)))))
  let flight:Perch&{id:string}|undefined
  // The chart's teleport: fade out, set down beside the place, count it as reached.
  function flyTo(id:string) {
    if(!state.settings.travel.free) return
    flight={id,...perch(visit.areas.find(a=>a.id===id)!,selected.find(s=>id in s.owns),field.terrain)}
  }
  ui?.connect(sim,flyTo)
  camera.fov = 50
  chase.step(sim,false)
  const pos: [number,number,number] = [0,0,0]
  const benchmark: { player?: Player; recorder?: Recorder } = {}
  let remainder = 0, interpolate = false
  // Returns the time the picture moves on: the frame's own, not the steps taken,
  // since at 199 Hz most frames bring none. Zero when paused or held.
  function advance(seconds: number) {
    let shown = Math.min(5*dt,seconds)
    remainder += shown
    let ticks = 0
    while (ticks<5 && remainder>=dt) {
      if (!field.terrain.pages.supported(sim.frame,sim.position.x,sim.position.z)) { reset(); shown=0; break }
      if (benchmark.player?.done) { reset(); shown=0; break }
      sim.settings = state.settings
      const c = benchmark.player ? benchmark.player.next(sim) : ui!.input.read(sim)
      if (benchmark.player?.waiting) { reset(); shown=0; break }
      benchmark.recorder?.record(sim,c)
      previous.read(sim,chase,camera)
      ui?.guide.step(sim,c)
      const {frame} = sim
      if(flight) {
        sim.dark=true
        sim.fade=Math.min(1,sim.fade+dt*3)
        c.consume()
        if(sim.fade===1) {
          sim.relocate(flight.frame,flight.position,flight.yaw,flight.pitch)
          visit.arrive(flight.id,sim.frame,sim.position)
          flight=undefined
          chase.step(sim,true)
          reset()
          break
        }
        remainder-=dt
        ticks++
        continue
      }
      sim.step(c)
      if (frame==='threshold' && sim.frame==='surface' && !sim.journey) previous.shift(offset,1)
      if (frame==='surface' && sim.frame==='threshold' && sim.mode!=='waking') previous.shift(offset,-1)
      chase.step(sim,!!(c.pitch || c.yaw))
      interpolate = sim.mode!=='waking'
      remainder -= dt
      ticks++
    }
    state.frame = sim.frame
    pose.read(sim,chase,camera)
    if (interpolate) pose.interpolate(previous,1-remainder/dt)
    eye.copy(pose.eye)
    camera.quaternion.copy(pose.rotation)
    return shown
  }

  let light = traveller.light
  function prepare() {
    eye.toArray(pos)
    // Stream the upper quay during the gangway walk. RouteSession takes
    // ownership of both ends only when the passenger casts off.
    const boarding=!sim.journey && sim.vehicle?.kind==='galley' && sim.position.distanceToSquared(berth)<15**2
    if(sim.frame==='threshold') gpu.frame.uTraveller.value.copy(pose.position).add(offset)
    else gpu.frame.uTraveller.value.copy(sim.mode==='free' ? eye : pose.position)
    const site = stream.update(sim.frame,sim.position,sim.velocity,pos,gpu.quality.lodScale,
      boarding ? crossing.to.site : sim.frame==='threshold' ? 'enchanted-wood' :
        sim.position.distanceToSquared(oak)<110**2 ? 'deeper-slumber' : undefined,sim.journey)
    graph.uniforms.uWaveTime.value=pose.time
    const land = field.update(sim.frame,pos,sim.position)
    light = land.light
    // Nothing of the far country is seen through the roof of the wood.
    if (sim.frame==='surface' && gpu.frame.uClimate.value.y===1) for (const e of stream.entries)
      if (e.origin.distanceToSquared(eye)>1200**2) e.stream.root.visible = false
    return site && site.frame===sim.frame && site.zone===land.zone && Math.hypot(pos[0]-site.origin[0],pos[1]-site.origin[1],pos[2]-site.origin[2])<site.radius ? site : land
  }

  const forward = new Vector3()
  function snapshot() {
    state.frame = sim.frame
    state.travel = sim.snapshot()
    state.pose = { position:sim.savedPosition,forward:camera.getWorldDirection(forward).toArray(),up:[0,1,0] }
  }

  advance(0)
  prepare()
  const [releasePrograms]=await Promise.all([variants,stream.ready()])
  if (!state.travel && sim.frame==='surface') {
    sim.resumeWalker()
    chase.step(sim,true)
    advance(0)
    prepare()
    await stream.ready()
  }
  if (sim.journey?.resuming && !sim.journey.active) {
    sim.journey.open()
    chase.step(sim,false)
  }
  visit(sim.frame,sim.position,0)
  function reset() {
    remainder = 0
    interpolate = false
  }
  const lifetime = new AbortController()
  let disposed = false
  return {
    signal:lifetime.signal,
    get disposed() { return disposed },
    get light() { return light },
    pose,field,models,reset,flyTo,benchmark,sim,stream,terrain:field.terrain,player,doors:models.doors,advance,prepare,snapshot,chase,update:models.update,
    async dispose() {
      disposed = true
      lifetime.abort()
      if (ui) {
        graph.passes.splice(graph.passes.indexOf(ui.sight.pass),1)
        ui.dispose()
      }
      sim.dispose()
      releasePrograms()
      field.dispose()
      let stopped=false
      const done = Promise.all([stream.dispose(),models.dispose()]).then(()=>{ stopped=true })
      while (!stopped) {
        await new Promise(requestAnimationFrame)
        gpu.queue.drain()
      }
      await done
    },
  }
}
