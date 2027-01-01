// The legs of the whole trip, from the Gate to waking, by the same waypoints tools/node/journey.ts
// drives in the game, here with the simulation's controls and no picture.
import assert from 'node:assert/strict'
import type { Vec3 } from '../../../src/core/frames.ts'
import { Controls, type Simulation } from '../../../src/travel/simulation.ts'
import { itinerary } from '../../node/itinerary.ts'
import { cloud } from '../../../src/terrain/decks.ts'
import { gangway } from '../../../src/vehicles/galley.ts'

export function walkRoute(sim:Simulation,leg:(label:string)=>void) {
  const w=itinerary(), p=sim.position
  let held=new Set<string>(), fresh=new Set<string>(), label=w.labels[0], harbour=''
  function check(ok:unknown,why:string) {
    assert.ok(ok,[label,why,sim.mode,sim.frame,p.toArray().map(Math.round),Math.round(sim.time)].join(' '))
  }
  function keys(...wanted:string[]) {
    fresh=new Set(wanted.filter(code=>!held.has(code)))
    held=new Set(wanted)
  }
  function step(n=1) {
    for(let i=0;i<n;i++) {
      const c=new Controls()
      c.forward=Number(held.has('W'))-Number(held.has('S'))
      c.sprint=held.has('Shift')
      c.right=Number(held.has('D'))-Number(held.has('A'))
      c.act=fresh.has('F')
      c.wake=fresh.has('R')
      c.harbour=harbour
      c.depart=fresh.has('H')
      harbour=''
      fresh.clear()
      sim.step(c)
    }
  }
  const aim=(yaw:number,pitch=0)=>{ sim.yaw=yaw; sim.pitch=pitch }
  function go([x,,z]:Vec3) {
    for(let best=Infinity,stuck=0;;) {
      const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
      if(d<.18) break
      check(stuck++<200,'blocked going to '+[x,z])
      if(d<best-.025) { best=d; stuck=0 }
      aim(Math.atan2(-dx,-dz),-.08)
      const speed=Math.hypot(sim.velocity.x,sim.velocity.z)
      if(d<speed*speed/32+.06) keys()
      else if(d<2) keys('W')
      else keys('W','Shift')
      step()
    }
    keys()
    step(26)
  }
  function act(mode:string) {
    keys('F')
    step(55)
    keys()
    check(sim.mode===mode,'expected '+mode)
  }
  function sail(id:string) {
    harbour=id
    step()
    check(sim.harbour===id,'order not taken')
    for(let i=0;sim.harbour;i++) {
      check(i<36000,'sail stalled')
      step()
    }
    step(60)
  }
  function passage(id?:string) {
    keys('F')
    step()
    keys()
    check(sim.journey && (!id || sim.journey.route.id===id),'no passage '+id)
    for(let i=0;sim.journey;i++) {
      check(i<40000,'stalled on the passage')
      step()
    }
    step(60)
  }
  function fly(x:number,y:number,z:number) {
    for(let i=0;Math.hypot(x-p.x,y-p.y,z-p.z)>34;i++) {
      const dx=x-p.x,dz=z-p.z
      check(i<9000,'flight stalled')
      aim(Math.atan2(-dx,-dz),Math.atan2(y-p.y,Math.hypot(dx,dz)))
      keys('W')
      step()
    }
  }
  function land([x,y,z]:Vec3) {
    keys()
    step(110)
    for(let i=0;;i++) {
      const dx=x-p.x,dy=y-p.y,dz=z-p.z, d=Math.hypot(dx,dy,dz)
      if(d<.18 && sim.speed<1) break
      check(i<900,'missed the landing')
      aim(Math.atan2(-dx,-dz),Math.atan2(dy,Math.hypot(dx,dz)))
      if(d<sim.velocity.lengthSq()/68) keys()
      else keys('W')
      step()
    }
    keys()
  }
  function through([x,,z]:Vec3) {
    for(let k=0;Math.hypot(x-p.x,z-p.z)>1.4;k++) {
      check(k<400,'way blocked to '+[x,z])
      aim(Math.atan2(p.x-x,p.z-z),-.08)
      keys('W','Shift')
      step()
    }
  }
  const legs:Record<string,()=>void>={
    Gate() {
      through([0,0,314])
      for(const [x,y,z] of w.down) {
        through(sim.frame==='surface'?[x+w.offset[0],y,z+w.offset[2]]:[x,y,z])
        if(z===w.seam) while(sim.frame==='threshold') step()
      }
    },
    Wood() {
      for(const q of w.trail) through(q)
      for(const q of w.wood) go(q)
      go(sim.world.find('ulthar'))
    },
    ulthar() {},
    Skai() {
      for(const q of w.skai) go(q)
      go(sim.world.find('dylath-leen'))
    },
    'dylath-leen'() { go(w.pier); act('aboard') },
    celephais() { sail('celephais'); act('walk'); for(const q of w.ashore) go(q) },
    ...Object.fromEntries(w.town.map((q,i)=>['city-'+i,()=>{
      go(q)
      if(i===w.town.length-1) { go(w.wharf); act('aboard') }
    }])),
    ascent() { keys('H'); step(); keys(); check(sim.journey,'no sky passage'); for(let i=0;sim.journey;i++) { check(i<40000,'stalled aloft'); step() } step(60) },
    Serannian() {
      // Off the helm on the foredeck, then aft along the starboard aisle to the gangway.
      act('walk')
      const gangwayZ=cloud[2]-gangway('galley').offset
      aim(0)
      keys('D'); step(15); keys(); step(13)
      keys('S'); for(let i=0;i<600 && p.z<gangwayZ;i++) step()
      keys(); step(13)
      keys('A'); step(15); keys(); step(13)
      for(const q of w.stairs) go(q)
    },
    descent() {
      keys('H'); step(); keys()
      check(sim.journey,'no passage down')
      for(let i=0;sim.journey;i++) { check(i<40000,'stalled coming down'); step() }
      step(60)
    },
    inganok() {
      if(sim.mode!=='aboard') act('aboard')
      sail('inganok')
      act('walk')
      go(w.north)
      go(sim.vehicles.find(v=>v.kind==='yak'&&v.home==='inganok')!.position.toArray())
      act('mounted')
      go(sim.world.find('inganok'))
    },
    onyx() {
      go(w.ledge[0])
      keys('W','Shift')
      for(const [i,[x,,z]] of w.ledge.entries()) for(let k=0;Math.hypot(x-p.x,z-p.z)>(sim.vehicle?6:1.9);k++) {
        check(k<300,'ledge '+i)
        aim(Math.atan2(p.x-x,p.z-z),i<626?.26:-.08)
        step()
      }
    },
    desert() { go(sim.world.find('rock-desert')); for(const q of w.desert) go(q); act('flying') },
    sentinels() { fly(-240,2070,-7440); fly(-240,2460,-8180); keys(); aim(Math.PI,-.59); step(105) },
    Kadath() {
      for(const q of w.castle) fly(...q)
      land(w.forecourt)
      act('walk')
      for(const q of w.halls) go(q)
      step(3600)
      for(const q of w.sill) go(q)
      act('flying')
    },
    night() {
      fly(2800,5400,-13880)
      fly(2800,5110,-11500)
      land(sim.world.routes.find(r=>r.id==='kadath')!.segments[0].entry.position)
    },
    void:()=>passage('kadath'),
    leap:()=>passage('leap'),
    terrace() {},
    wake() {
      keys('R')
      step(60)
      for(let k=0;sim.mode==='waking';k++) { check(k<6000,'gate not ready'); step() }
      step(20)
      check(sim.frame==='threshold'&&sim.mode==='walk','wake failed')
    },
  }
  for(const name of w.labels) {
    label=name
    leg(name)
    legs[name]()
  }
}
