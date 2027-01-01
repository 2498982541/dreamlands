import assert from 'node:assert/strict'
import { globSync, writeFileSync } from 'node:fs'
import { DoubleSide, Mesh, PerspectiveCamera, Ray, Vector3 } from 'three'
import { EventBus } from '../../../src/core/events.ts'
import { newGame } from '../../../src/core/save.ts'
import type { Passage } from '../../../src/routes/path.ts'
import { interiors } from '../../../src/routes/interiors.ts'
import { mappedPlace } from '../../../src/routes/places.ts'
import { Chase } from '../../../src/travel/camera.ts'
import { scenery, tunnel } from '../../../src/routes/scenery.ts'
import { sea, island } from '../../../src/travel/testing/sea.ts'
import { connections, endpoints } from './inventory.ts'
import { find,terrain,solids } from './slice.ts'
import { gangway } from '../../../src/vehicles/galley.ts'
import { boarding } from './boarding.ts'
import { docks } from '../../../src/terrain/decks.ts'
import { Deck } from '../../../src/vehicles/deck.ts'
import { afloat, sailingSpeed } from '../../../src/travel/navigation.ts'
import { seaColumns, fallColumns, ocean,waterfall } from '../../../src/terrain/water.ts'
import { brink } from '../../../src/terrain/field.ts'
import { flat } from '../../../src/terrain/index.ts'
import { Player, Recorder } from '../../../src/travel/benchmark.ts'
import { Contact } from '../../../src/travel/collision.ts'
import { Controls, dt, Simulation, pace } from '../../../src/travel/simulation.ts'
import { turn } from '../../../src/travel/journey.ts'
import { embark, cross } from './run.ts'

function create(routes: Passage[]) {
  const state = newGame('surface',{ position:[0,0,0],forward:[0,0,-1],up:[0,1,0] })
  const pins = new Set<string>()
  const events = new EventBus()
  const sounds: string[] = []
  events.on('sound',e => sounds.push(e.name))
  const residence = {
    ready:true,
    pin(id: string) {
      pins.add(id)
      return () => { assert.ok(pins.delete(id)) }
    },
    collisionReady(id: string) { return this.ready && pins.has(id) },
  }
  const sim = new Simulation({ routes,find,contact:new Contact(routes.length ? terrain : flat,routes.length ? solids : []),events,residence },
    state.settings,'surface',[0,0,0])
  return { sim,residence,pins,sounds }
}

function prove(routes: Passage[],r: Passage,reverse: boolean) {
  const { sim,residence,pins,sounds } = create(routes)
  residence.ready = false
  const c = new Controls()
  embark(sim,r,reverse)
  for (let i=0; i<12; i++) sim.step(c)
  assert.equal(sim.journey!.active,false)
  assert.equal(pins.size,new Set([r.from.site,r.to.site,...r.preload]).size)
  residence.ready = true
  const chase = new Chase([]), camera = new PerspectiveCamera(), eye = new Vector3(), previous = new Vector3()
  const journey = sim.journey!
  const ship=sim.vehicle, keel=ship?.position.clone(), delta=new Vector3()
  let vehicleYaw = ship?.yaw
  let yaw = sim.yaw, pitch = sim.pitch, tick = 0, maxEye = 0
  const start = performance.now()
  const result = cross(sim,true,() => {
    if (vehicleYaw!==undefined && sim.vehicle) {
      assert.ok(Math.abs(turn(sim.vehicle.yaw-vehicleYaw))<.06,r.id+' vehicle snapped')
      if (ship?.mode==='aboard' && sim.journey) {
        if (journey.distance<=450) {
          delta.subVectors(ship.position,keel!).y=0
          const yaw=sim.world.contact.sail(keel!,delta,1,vehicleYaw,ship.yaw,gangway(ship.kind).hull)
          assert.ok(Math.abs(yaw-ship.yaw)<1e-6 && Math.hypot(keel!.x-ship.position.x,keel!.z-ship.position.z)<.001,
            r.id+' hull blocked at '+journey.distance)
        }
        keel!.copy(ship.position)
      }
      vehicleYaw = sim.vehicle.yaw
    }
    chase.step(sim,false)
    chase.apply(sim,camera,eye)
    eye.add(journey.segment.offset)
    if (++tick>52 && sim.journey) {
      assert.ok(Math.abs(sim.yaw-yaw)<.05,r.id+' camera reversal')
      if (pitch===sim.pitch) maxEye = Math.max(maxEye,eye.distanceTo(previous))
    }
    yaw = sim.yaw
    pitch = sim.pitch
    previous.copy(eye)
  },() => {})
  assert.ok(maxEye<3,r.id+' camera cut '+maxEye)
  const ms = (performance.now()-start)/result.ticks
  assert.ok(ms<=1.5)
  assert.ok(sounds.length>=r.segments.length)
  assert.equal(pins.size,0)
  const wake = create(routes)
  embark(wake.sim,r,reverse)
  c.forward = 1
  for (let t=0; t<160; t++) wake.sim.step(c)
  c.wake = true
  for (let t=0; t<61; t++) wake.sim.step(c)
  assert.equal(wake.sim.frame,'threshold')
  assert.equal(wake.sim.mode,'walk')
  assert.equal(wake.pins.size,0)
  assert.equal(wake.sim.snapshot().fleet,undefined,r.id+' stranded carrier after wake')
  console.log(r.id,reverse ? 'reverse' : 'forward',result,'ms/step',+ms.toFixed(5))
}

function shaft(route: Passage) {
  let attached = 0, detached = 0, checks = 0
  const stair = { ...route,attach() { attached++; return () => { detached++ } } }
  const { sim,residence } = create([stair])
  const ready = residence.collisionReady.bind(residence)
  residence.collisionReady = id => { checks++; return ready(id) }
  embark(sim,stair,false)
  assert.equal(checks,2)
  assert.equal(attached,1)
  const c = new Controls(), chase = new Chase([]), eye = new Vector3()
  const [x,,z] = stair.segments[0].entry.position
  c.forward = 1
  for (let i=0; i<600; i++) sim.step(c)
  c.forward = 0
  for (let i=0; i<60; i++) sim.step(c)
  sim.yaw = Math.atan2(sim.position.x-x+7,sim.position.z-z)
  for (let i=0; i<180; i++) { sim.step(c); chase.step(sim,false) }
  chase.apply(sim,new PerspectiveCamera(),eye)
  assert.ok(Math.hypot(eye.x-x+7,eye.z-z)<11.3,'camera left shaft')
  sim.wake()
  assert.equal(detached,1)
  sim.dispose()
}

function journeys() {
  const distance = (a: string,b: string) => new Vector3(...mappedPlace(a)).distanceTo(new Vector3(...mappedPlace(b)))
  const paths = [
    ['run',distance('ulthar','dylath-leen')],['run',1755],['aboard',distance('celephais','inganok')],
    ['free',distance('celephais','sentinels')],['free',32000],['walk',320],['mounted',1400],['flying',5500],
  ] as const
  for (const [mode,length] of paths) {
    const { sim } = create([])
    const c = new Controls()
    if (mode==='aboard') sim.world.contact.terrain = sea
    if (mode==='mounted' || mode==='flying' || mode==='aboard') {
      const kind = mode==='mounted' ? 'horse' : mode==='flying' ? 'shantak' : 'galley'
      const v = sim.vehicles.find(v => v.kind===kind)!
      if (kind==='galley') sim.position.set(...docks.get(v.home)!.home.shore)
      else {
        // Isolate the speed run from the drop off the real stable's paving.
        v.position.y=0
        sim.position.copy(v.position)
      }
      c.act = true
      for (let t=0; t<52; t++) sim.step(c)
      assert.equal(sim.vehicle,v)
    }
    c.forward = 1
    c.sprint = mode==='run'
    sim.settings.travel.free = mode==='free'
    // Clear the quay to the west before the hull turns.
    if (mode==='aboard') sim.yaw = Math.PI/2
    const axis = mode==='aboard' ? 'x' : 'z'
    const origin = sim.position[axis]
    let ticks = 0, expected = 0
    // A ship keeps her old speed near a harbour and doubles it in open water.
    const cruise = mode==='aboard' ? sailingSpeed(sea) : () => pace[mode]
    while (origin-sim.position[axis]<length) {
      const before = sim.position[axis]
      sim.step(c)
      expected += (before-sim.position[axis])/cruise(sim.position.x,sim.position.z)
      assert.equal(sim.mode,mode)
      assert.ok(++ticks<40000)
    }
    const seconds = ticks*dt
    assert.ok(Math.abs(seconds-expected)<1.5,mode+' took '+seconds+' s for '+expected)
    if (mode==='aboard') assert.ok(seconds<.75*length/pace.aboard,'no faster in open water')
    console.log(mode,length.toFixed(1)+' m',seconds.toFixed(2)+' s')
  }
}

function record(routes: Passage[],name: 'flight' | 'voyage') {
  const { sim } = create(routes)
  if (name==='flight') {
    sim.position.set(16960,250,3000)
    sim.settings.travel.free = true
  } else sim.position.set(...docks.get('celephais')!.home.shore)
  const recorder = new Recorder(sim,8,'p1d-probe')
  const c = new Controls()
  for (let t=0; t<30/dt; t++) {
    if (name==='flight') {
      c.forward = 1
      c.rise = t<65 ? .25 : 0
      c.yaw = t<990 ? 0 : .004*Math.sin(.003*(t-990))
    } else {
      c.act = t===0
      c.depart = t===70
    }
    recorder.record(sim,c)
    sim.step(c)
  }
  const data = JSON.stringify(recorder.path)
  const player = new Player(JSON.parse(data)), { sim:replay,residence } = create(routes)
  player.start(replay)
  let ticks = 0
  while (!player.done) {
    residence.ready = ticks>=90
    const c = player.next(replay)
    if (!player.waiting) replay.step(c)
    assert.ok(++ticks<1900)
  }
  if (name==='voyage') {
    assert.equal(player.waitSteps,20)
    console.log('Delayed voyage wait',player.waitSteps,'polls',player.waitMs,'ms')
  }
  assert.deepEqual(sim.position,replay.position)
  if (name==='voyage') assert.equal(replay.journey?.route.id,'celephais-serannian')
  writeFileSync('build/shots/travel/'+name+'.json',data)
}

function detour() {
  const { sim } = create([])
  const c = new Controls()
  sim.world.contact.terrain = sea
  sim.position.set(...docks.get('celephais')!.home.shore)
  c.act = true
  for (let i=0; i<54; i++) sim.step(c)
  const v=sim.vehicle!
  c.harbour = 'inganok'
  const target = new Vector3(...docks.get(c.harbour)!.home.socket)
  for (let i=0; i<320/dt; i++) {
    sim.step(c)
    assert.ok(Math.hypot(v.position.x-island[0],v.position.z-island[1])>52.35)
    assert.ok(Math.abs(sim.position.y-v.position.y-v.seat*Math.cos(sim.bank)-Deck.station.x*(1+sim.aft/Deck.station.z)*Math.sin(sim.bank))<1e-6)
  }
  assert.ok(v.position.distanceTo(target)<1)
  assert.equal(sim.harbour,'')
  c.act = true
  for (let i=0; i<54; i++) sim.step(c)
  assert.equal(sim.mode,'walk')
  assert.equal(sim.vehicle,undefined)
  console.log('Island detour to Inganok passed')
}

export async function passages() {
  const routes: Passage[] = []
  for (const filename of globSync('src/routes/*/route.ts').sort())
    routes.push((await import('../../../'+filename)).route.fit(find,terrain))
  return routes
}

export async function proof() {
  for (const [id,hall] of Object.entries(interiors(find)))
    for (const [x,y,z] of [hall.entry,hall.exit])
      assert.ok(Math.abs(terrain.sample(hall.frame,x,z).height-y)<.002,id+' off ground')
  const routes = await passages()
  assert.deepEqual(routes.map(r => r.id).sort(),Object.keys(connections).sort())
  for (const r of routes) {
    const c = connections[r.id]
    assert.equal(r.from.site,c.from,r.id+' origin')
    assert.equal(r.to.site,c.to,r.id+' destination')
    assert.equal(r.reversible,c.reverse,r.id+' direction')
    assert.equal(r.mode,c.mode)
    assert.equal(r.segments.map(p => p.frame).join(' '),c.frames)
    endpoints(r,find,terrain)
    const model = scenery(r)
    if (c.enclosure.includes('shaft')) {
      let rim: Vector3[] = []
      for (const mesh of model.children) {
        if (!(mesh instanceof Mesh) || mesh.name!=='shaft') continue
        const { position,uv } = mesh.geometry.attributes
        const ring: Vector3[] = []
        for (let i=0; i<position.count; i++) {
          const p = new Vector3().fromBufferAttribute(position,i)
          if (uv.getY(i)===0 && rim.length) assert.ok(p.distanceTo(rim[i])<.002,r.id+' open joint')
          ring.push(p)
          if (uv.getX(i)===1) {
            assert.ok(p.distanceTo(ring[0])<.002,r.id+' split wall')
            rim = ring.splice(0)
          }
        }
      }
    }
    if (r.mode==='aboard') {
      const course = r.segments[0]
      // Only the part of the bow already over the waterfall can leave the sea.
      const black=r.id==='black-galley', {hull}=gangway(black?'black':'galley')
      const lip={...terrain,depth:(x:number,z:number)=>x<brink(z) ? Infinity : terrain.depth(x,z)}
      for (let i=0; i<course.length; i+=2) {
        const {position:[x,y,z],forward:[a,,b]} = course.sample(i)
        const bowOver=black && course.length-i<=Math.hypot(hull.bow,hull.beam)
        assert.ok(x>=brink(z) && Math.abs(y-2)<.1 && afloat(bowOver ? lip : terrain,x,z,-a,-b,hull),r.id+' grounded at '+i)
      }
    }
    if (r.id==='black-galley') {
      const moon = r.segments.at(-1)!
      for (let m=0; m<=Math.ceil(moon.length*10); m++) {
        const [x,y,z] = moon.sample(Math.min(m/10,moon.length)).position
        const ground = terrain.sample('moon',x,z)
        assert.ok(ground.hasGround && y>=ground.height-1e-5,'black galley below lunar ground at '+x)
      }
      const sea = ocean(), fall = waterfall()
      sea.computeBoundingBox()
      fall.computeBoundingBox()
      const bounds = sea.boundingBox!.union(fall.boundingBox!)
      assert.ok(bounds.max.x-bounds.min.x>16000 && bounds.max.y-bounds.min.y>700,'split wave chart')
      const a = sea.attributes.position, b = fall.attributes.position
      assert.equal(a.count/seaColumns,b.count/fallColumns)
      for (let i=0,j=0;i<a.count;i+=seaColumns,j+=fallColumns)
        assert.ok(a.getX(i)===b.getX(j) && a.getZ(i)===b.getZ(j) && a.getY(i)===b.getY(j))
    }
    if (r.id==='koth' && model.children.some(m => m.name==='treads')) {
      const ray = new Ray(new Vector3(),new Vector3(0,-1,0))
      for (const [i,part] of r.segments.entries()) {
        const stairs = tunnel(r).colliders[2*i]
        for (let m=0; m<part.length; m+=.05) {
          ray.origin.set(...part.sample(m).position).add(part.offset).y += 1
          const floor = stairs.raycastFirst(ray,DoubleSide)
          assert.ok(floor && Math.abs(floor.distance-1)<.005,'Koth lost footing at '+m)
        }
      }
    }
    if (c.enclosure.includes('treads')) {
      assert.equal(model.children.filter(m => m.name==='treads').length,r.segments.length,r.id+' missing treads')
    }
  }
  shaft(routes.find(r => r.id==='sarkomand')!)
  journeys()
  detour()
  await boarding()
  record(routes,'flight')
  record(routes,'voyage')
  for (const r of routes) {
    prove(routes,r,false)
    if (connections[r.id].reverse) prove(routes,r,true)
  }
  return routes
}
