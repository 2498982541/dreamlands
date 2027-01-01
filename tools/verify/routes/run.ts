import { seat } from '../../../src/creatures/shantak/clip.ts'
import { Euler, MathUtils, Vector3 } from 'three'
import { docks } from '../../../src/terrain/decks.ts'
import { gangway } from '../../../src/vehicles/galley.ts'
import { frames } from '../../../src/core/frames.ts'
import type { Passage } from '../../../src/routes/path.ts'
import { Controls, dt, Simulation } from '../../../src/travel/simulation.ts'
import { Deck } from '../../../src/vehicles/deck.ts'

export function requireTravel(value: unknown,message: string): asserts value {
  if (!value) throw new Error(message)
}

export function embark(sim: Simulation,route: Passage,reverse: boolean) {
  const entry = reverse ? route.segments.at(-1)!.exit : route.segments[0].entry
  sim.frame = reverse ? route.to.frame : route.from.frame
  sim.position.set(...entry.position)
  const sign = reverse ? 1 : -1
  sim.yaw = sim.facing = Math.atan2(sign*entry.forward[0],sign*entry.forward[2])
  const c = new Controls()
  if (!reverse && (route.mode==='aboard' || route.mode==='dive' || route.mode==='flying')) {
    if (route.mode==='aboard') sim.position.set(...docks.get(route.from.site)!.home.shore)
    else if (route.mode==='dive') sim.position.x += 4.2
    else sim.position.y -= seat
    c.act = true
    const last = new Vector3()
    for (let t=0; t<51; t++) {
      last.copy(sim.position)
      sim.step(c)
      requireTravel(last.distanceTo(sim.position)<.13,route.id+' boarding cut')
    }
    requireTravel(sim.vehicle,route.id+' no mount')
  }
  if (reverse && route.mode==='aboard') {
    const galley=sim.vehicles.find(v=>v.kind==='galley' && v.home===route.from.site)!
    galley.position.copy(sim.position).y-=galley.seat
    galley.position.z-=gangway(galley.kind).offset
    sim.position.z=galley.position.z
    galley.yaw=0
  }
  if (route.id==='leap') {
    sim.vehicle = sim.vehicles.find(v => v.home==='kadath')!
    sim.vehicle.frame = 'void'
    sim.vehicle.position.copy(sim.position).y -= seat
    sim.mode = 'flying'
  }
  c.depart = true
  sim.step(c)
  requireTravel(sim.journey?.route===route && sim.journey.reverse===reverse,route.id+' entry failed')
}

export function checkpoints(r: Passage,reverse: boolean) {
  const shots = [r.length*.55]
  if (r.mode==='aboard' || r.id==='sunken-city') shots.push(r.length-18)
  if (r.id==='leap') shots.push(r.length-50)
  if (r.id==='night-gaunts') shots.push(r.length-25)
  if (r.id==='black-galley') shots.push(r.segments[1].start+135,r.segments[1].start+183)
  if (r.id==='celephais-serannian') shots.push(r.segments[1].start+1020)
  for (const [i,p] of r.segments.entries()) {
    if (i>0) shots.push(p.start-.99,p.start+.99)
    for (const [t,name] of p.cues)
      if (['talons','release','singing','breaker','waves-cease','rose-clouds','earthrise','oil-swell','iron-ring','three-horns'].includes(name))
        shots.push(p.start+p.length*t+(name==='talons' ? 5 : name==='breaker' ? 81 : name==='three-horns' ? 12 : 0))
  }
  return shots.sort((a,b) => reverse ? b-a : a-b)
}

export function cross(sim: Simulation,deferFlight: boolean,afterStep: () => void,capture: (at: number) => void) {
  const j = sim.journey!
  const { route,reverse } = j
  const name = route.id
  const ends = [route.from.site,route.to.site,...route.preload]
  const shots = checkpoints(route,reverse)
  const c = new Controls()
  c.forward = route.mode==='walk' ? 1 : -1
  c.right = 1
  c.rise = -1
  const p = new Vector3(), last = new Vector3(), tangent = new Vector3()
  let ticks = 0, maxStep = 0, index = 0, maxTurn = 0
  const carrier=sim.vehicle
  const returning=reverse && route.mode==='dive' && !deferFlight
  const boat=returning && sim.vehicles.find(v=>v.id===sim.snapshot().diving)!
  const rotation=new Euler(), feet=new Vector3()
  let gravity = j.gravity
  while (sim.journey) {
    const prev = j.distance
    last.copy(j.position).add(j.segment.offset)
    feet.copy(sim.position).add(j.segment.offset)
    tangent.copy(j.direction)
    if (deferFlight && ticks===380) sim.settings.travel.free = true
    c.pitch = ticks===120 ? .16 : ticks===140 ? -.16 : 0
    const pitch = sim.pitch
    sim.step(c)
    afterStep()
    requireTravel(Math.abs(sim.pitch-pitch-c.pitch)<1e-6,name+' look locked')
    requireTravel(j.active,name+' missing route')
    const part = j.segment
    const step = p.copy(j.position).add(part.offset).distanceTo(last)
    const stride = p.copy(sim.position).add(part.offset).distanceTo(feet)
    requireTravel(stride<=.94+(j.deck ? dt*4.5 : 0),name+' passenger cut '+stride+' at '+j.distance)
    const angle = tangent.angleTo(j.direction)
    maxStep = Math.max(maxStep,step)
    maxTurn = Math.max(maxTurn,angle)
    const [lo,hi] = frames[sim.frame].bounds
    if (!(step<=.94 && angle<.18 && sim.frame===part.frame && sim.position.y>=lo && sim.position.y<=hi &&
      Math.abs(gravity-j.gravity)<.2 && (reverse ? prev>=j.distance : prev<=j.distance)))
      throw new Error(JSON.stringify({ name,step,angle,gravity,distance:j.distance,frame:sim.frame,pos:sim.position }))
    gravity = j.gravity
    if (sim.journey) {
      requireTravel(sim.authority===(route.mode==='walk' ? 'path' : 'journey'),name+' authority lost')
      if (j.speed>0 && route.mode==='aboard') {
        requireTravel(sim.vehicle===carrier,name+' lost carrier')
        if(j.deck) p.copy(j.deck.feet)
        else {
          const k=1+sim.aft/Deck.station.z
          p.set(Deck.station.x*k,carrier!.seat,Deck.station.z*k)
        }
        p.applyEuler(rotation.set(sim.shipPitch,carrier!.yaw,sim.bank,'YXZ')).add(carrier!.position)
        requireTravel(p.distanceToSquared(sim.position)<1e-8,name+' detached passenger')
      } else if (boat && j.distance<6) {
        p.copy(boat.position).y+=boat.seat
        p.lerp(j.position,MathUtils.smoothstep(j.distance,0,6))
        requireTravel(p.distanceTo(sim.position)<.001 && stride<.11,name+' diver detached')
      } else if (j.speed>0) requireTravel(sim.position.distanceToSquared(j.position)<1e-8,name+' movement leaked')
      for (let i=0; i<ends.length; i++) requireTravel(j.collisionReady(ends[i]),'endpoint evicted')
    }
    if (index<shots.length && (reverse ? shots[index]>=j.distance : shots[index]<=j.distance)) {
      capture(shots[index++])
    }
    if (++ticks>110000) throw new Error(name+' stalled')
  }
  const final = reverse ? route.segments[0].entry : route.segments.at(-1)!.exit
  const exit=new Vector3(...final.position)
  requireTravel(j.position.distanceTo(exit)<1e-6,name+' missed exit')
  if (j.deck) {
    if (!reverse) exit.z-=gangway('galley').offset
    requireTravel(Math.hypot(carrier!.position.x-exit.x,carrier!.position.z-exit.z)<.001,name+' carrier misplaced')
    p.copy(j.deck.feet).applyEuler(rotation.set(0,carrier!.yaw,sim.bank,'YXZ')).add(carrier!.position)
    requireTravel(p.distanceTo(sim.position)<.001,name+' landing misplaced')
  } else if (boat) {
    p.copy(boat.position).y+=boat.seat
    requireTravel(sim.vehicle===boat && sim.position.distanceTo(p)<.001,name+' missed boat')
  } else requireTravel(sim.position.distanceTo(exit)<1e-6,name+' passenger missed exit')
  requireTravel(sim.frame===(reverse ? route.from.frame : route.to.frame),name+' wrong exit')
  const landing = route.mode==='flying' ? 'flying' : (route.mode==='dive' || route.mode==='aboard') && reverse ? 'aboard' : 'walk'
  requireTravel(sim.mode===(deferFlight ? 'free' : landing) && sim.authority==='player',name+' did not release')
  requireTravel(index===shots.length,name+' missed reveal')
  return { ticks,seconds:+(dt*ticks).toFixed(2),maxStep:+maxStep.toFixed(4),maxTurn:+maxTurn.toFixed(4) }
}
