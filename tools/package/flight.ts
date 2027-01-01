import { dirname } from 'node:path'
import { Vector3 } from 'three'
import { names } from '../../src/regions/celephais/plan.ts'
import { site as sky } from '../../src/regions/serannian/site.ts'
import { route as crossing } from '../../src/routes/celephais-serannian/route.ts'
import { docks } from '../../src/terrain/decks.ts'
import { readSite } from '../bake/sites.ts'
import { solid } from '../verify/world/solid.ts'
import { localToFrame } from '../../src/core/coordinates.ts'
import type { Vec3 } from '../../src/core/frames.ts'
import { aran, port } from '../../src/regions/celephais/plan.ts'
import { EventBus } from '../../src/core/events.ts'
import { newGame } from '../../src/core/save.ts'
import { landmarks, mappedPlace } from '../../src/routes/places.ts'
import { bakedTerrain } from '../world/runtime.ts'
import { Player, Recorder } from '../../src/travel/benchmark.ts'
import { Contact } from '../../src/travel/collision.ts'
import { Controls, dt, Simulation } from '../../src/travel/simulation.ts'

// North across the harbour, then bank east towards the sea.
const courses:Record<string,Vec3[]>={
  harbour:[[0,68,1130],[0,68,-64],[-24,173,-178],[-75,414,-338],[aran[0],aran[1]+180,aran[2]]]
    .map(([x,y,z])=>localToFrame(port,[x,y,z])),
  sentinels:[[-2100,430,-5550],[-1600,1200,-6560],[-1320,1750,-7270],[-605,1980,-8000]],
}

const districts=await Promise.all(names.map(readSite))

export function flightWorld(dir:string) {
  const sites=[...districts,sky]
  const find=landmarks(sites)
  const terrain=bakedTerrain(dir)
  const contact=new Contact(terrain,sites.map(site=>solid(site,dirname(dir))))
  return {events:new EventBus(),find,contact,routes:[crossing.fit(find,terrain)],
    residence:{pin:()=>()=>{},collisionReady:()=>true}}
}

export function flight(dir:string,name='crossing') {
  const city=name==='city' || name==='crossing'
  const [x,,z] = mappedPlace('celephais')
  const state = newGame('surface',{ position:city?[x-110,130,z+680]:courses[name][0],forward:[0,0,-1],up:[0,1,0] })
  state.settings.travel.free = true
  const world=flightWorld(dir)
  const sim = new Simulation(world,state.settings,state.frame,state.pose.position)
  sim.pitch = -.31
  if (name==='harbour') sim.yaw=port.yaw
  if (name==='sentinels') sim.pitch=.11
  const recorder = new Recorder(sim,16,name==='crossing'?'p2-celephais-serannian-v2':name+'-v1')
  const c = new Controls()
  c.forward = 1
  if (!city) for(const [a,b,d] of courses[name].slice(1)) {
    const p=sim.position
    while(Math.hypot(a-p.x,b-p.y,d-p.z)>13) {
      const dx=a-p.x, dz=d-p.z, horizontal=Math.hypot(dx,dz)
      const heading=Math.atan2(-dx,-dz)-sim.yaw
      c.yaw=Math.max(-dt,Math.min(dt,heading))
      c.pitch=Math.max(-.01,Math.min(.01,(b-p.y)/horizontal*.32-.16-sim.pitch))
      const pitch=sim.pitch+c.pitch
      c.forward=1/Math.cos(pitch)
      c.rise=(b-p.y)/horizontal-Math.tan(pitch)
      recorder.record(sim,c)
      sim.step(c)
      if(sim.time>90) throw Error('Missed waypoint '+p.toArray())
    }
  }
  else for (let i=0; i<30/dt; i++) {
    const t = i*dt
    c.yaw = -dt*.25*Math.sin(Math.PI*Math.max(0,1-Math.abs(t-16)/5)/2)
    c.rise = -Math.sin(sim.pitch)+.09*Math.sin(t*Math.PI/15)
    recorder.record(sim,c)
    sim.step(c)
  }
  if (name==='crossing') voyage(sim,recorder)
  const player = new Player(recorder.path)
  const replay = new Simulation(sim.world,state.settings,state.frame,state.pose.position)
  player.start(replay)
  while (!player.done) {
    replay.step(player.next(replay))
    const { x,y,z } = replay.position
    if (replay.mode==='free' && y<world.contact.terrain.sample(replay.frame,x,z).height) throw Error('Grounded benchmark flight')
  }
  return recorder.path
}

function voyage(sim:Simulation,recorder:Recorder) {
  function step(c=new Controls()) {
    recorder.record(sim,c)
    sim.step(c)
  }
  const landing=new Vector3(...docks.get('celephais')!.point(4.2,0,1.15))
  for (const y of [95,1.6]) {
    const goal=landing.clone()
    goal.y=y
    while (goal.distanceTo(sim.position)>.06 || sim.speed>.1) {
      const d=goal.clone().sub(sim.position), c=new Controls()
      const turn=Math.atan2(-d.x,-d.z)-sim.yaw
      if (d.x*d.x+d.z*d.z>4) c.yaw=Math.max(-.026,Math.min(.026,Math.atan2(Math.sin(turn),Math.cos(turn))))
      c.pitch=Math.max(-.015,Math.min(.015,(y>50 ? -.26 : -.72)-sim.pitch))
      const pitch=sim.pitch+c.pitch
      d.setLength(Math.min(1,Math.sqrt(56*d.length())/55,d.length()/26))
      c.right=d.x*Math.cos(sim.yaw)-d.z*Math.sin(sim.yaw)
      c.forward=-(d.x*Math.sin(sim.yaw)+d.z*Math.cos(sim.yaw))/Math.cos(pitch)
      c.rise=d.y-c.forward*Math.sin(pitch)
      step(c)
      if (sim.time>95) throw Error('Missed gangway '+sim.position.toArray())
    }
  }
  sim.settings.travel.free=false
  for(let i=0;i<45;i++) step()
  step(Object.assign(new Controls(),{act:true}))
  while(sim.authority==='boarding') step()
  if(sim.mode!=='aboard') throw Error('Cannot board at '+sim.position.toArray())
  step(Object.assign(new Controls(),{depart:true}))
  if(!sim.journey) throw Error('Cannot cast off')
  while(sim.journey) {
    const c=new Controls(), j=sim.journey
    c.pitch=Math.min(.012,Math.max(-.012,(j.index===0 ? -.17 : .08)-sim.pitch))
    if (j.distance>75 && j.distance<101) c.forward=1
    step(c)
    if (sim.time>360) throw Error('Missed Serannian')
  }
  for(let i=0;i<60;i++) step()
}
