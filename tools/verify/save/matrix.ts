import assert from 'node:assert/strict'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { random } from '../../../src/core/random.ts'
import { site } from '../../../src/regions/onyx-path/site.ts'
import { gate,point } from '../../../src/regions/onyx-path/track.ts'
import { docks, nearestQuay } from '../../../src/terrain/decks.ts'
import type { Controls,Simulation } from '../../../src/travel/simulation.ts'
import { reload,start,step } from '../routes/slice.ts'
import { embark } from '../routes/run.ts'

export function crossings() {
  for(const id of ['ladder','black-galley']) for(const reverse of id==='ladder' ? [false,true] : [false]) {
    const sim=start([0,0,0])
    const route=sim.world.routes.find(r=>r.id===id)!
    embark(sim,route,reverse)
    const goal=route.segments[1].start+(id==='ladder' ? (reverse ? -20 : 20) : 135)
    const input={forward:1}
    for(let i=0;i<110000 && sim.journey && (reverse ? sim.journey.distance>goal : sim.journey.distance<goal);i++)
      step(sim,input)
    assert.ok(sim.journey && Math.abs(sim.journey.distance-goal)<1,id+' missed save point')
    const resumed=reload(sim)
    assert.equal(state(resumed),state(sim),id+' changed on reload')
    for(const s of [sim,resumed]) {
      for(let i=0;i<30000 && s.journey;i++) step(s,input)
      assert.ok(!s.journey && s.mode==='walk' && !s.fade,id+' failed to land')
      step(s,{},90)
      assert.ok(s.world.contact.grounded && !s.fade,id+' unsupported landing')
    }
    assert.equal(state(resumed),state(sim),id+' diverged after reload')
    console.log('Resumed',id,reverse?'down':'forward',goal,'m to landing',sim.position.toArray())
  }
}

const modes=['walking','riding','sailing','airship','free','falling','rescue','waking','leading','bolt'] as const
type Mode=typeof modes[number]

// A shuffled Euler circuit visits each ordered pair exactly once, including repeats.
function order(randomIndex:(n:number)=>number) {
  const edges=new Map(modes.map(m=>[m,[...modes]]))
  const stack:Mode[]=['walking'], path:Mode[]=[]
  while(stack.length) {
    const next=edges.get(stack.at(-1)!)!
    if (next.length) stack.push(next.splice(randomIndex(next.length),1)[0])
    else path.push(stack.pop()!)
  }
  return path.reverse()
}

function state(s:Simulation) {
  return JSON.stringify([s.frame,s.position,s.settings,s.authority,s.snapshot(),
    s.velocity,s.world.contact.grounded,s.time,s.gesture,s.stride,s.deck?.yaw,s.deck?.focus,
    s.ride.phase,s.ride.left,s.fade,s.wakeTime,
    s.vehicles.map(v=>[v.id,v.frame,v.position,v.yaw])])
}

export function matrix(seed:string) {
  console.log('Travel matrix seed',seed)
  const rand=random(seed), pick=(n:number)=>Math.floor(rand()*n)
  const walk=localToFrame(site,point(gate))
  let sim=start(walk), ticks=0, saves=0
  function run(n:number,input:Partial<Controls>={}) {
    ticks+=n
    step(sim,input,n)
  }
  function check(input:Partial<Controls>={},n=6) {
    const before=sim
    sim=reload(before)
    assert.equal(state(sim),state(before),'reload at '+ticks)
    run(n,input)
    step(before,input,n)
    assert.equal(state(sim),state(before),'continuation at '+ticks)
    before.dispose()
    saves++
  }
  // Cut only the distances between encounters. Keep the same fleet, encounter
  // clocks, settings and world. Each hand-over uses gameplay controls.
  function stage(p:Vec3) {
    sim.frame='surface'
    sim.position.set(...p)
    sim.velocity.setScalar(0)
    sim.yaw=0
  }
  function board() {
    const t=1+pick(47)
    run(t,{act:true})
    assert.equal(sim.authority,'boarding','missed transfer at '+sim.position.toArray())
    check({},52-t)
  }
  function enter(to:Mode) {
    sim.settings.travel.free=false
    if (sim.mode==='waking') run(60)
    if (to==='waking') {
      run(1+pick(49),{wake:true})
      assert.equal(sim.mode,'waking')
      return
    }
    if (sim.authority==='waiting') run(62)
    if (sim.journey || to==='sailing' && sim.mode==='aboard') run(61,{wake:true})
    if (sim.vehicle || sim.ride.leading) {
      sim.settings.travel.free=true
      run(1)
      sim.settings.travel.free=false
    }
    if (to==='leading' || to==='bolt') {
      if (sim.ride.fleeing) run(610)
      stage(walk)
      run(12)
      board()
      assert.equal(sim.vehicle,sim.ride.animal)
      stage(localToFrame(site,point(to==='leading'?71:-.4,0,sim.vehicle.seat)))
      run(1+pick(35))
      if (to==='leading') {
        assert.equal(sim.ride.phase,'balk')
        run(1,{act:true})
        assert.equal(sim.authority,'player')
        assert.ok(!sim.vehicle)
      } else {
        assert.equal(sim.ride.phase,'cry')
        check()
        run(55+pick(45))
        assert.equal(sim.ride.phase,'bolt')
      }
    } else if (to==='sailing' || to==='airship') {
      const dock=docks.get(to==='airship'?'celephais':'baharna')!
      stage(dock.home.shore)
      run(1)
      board()
      assert.equal(sim.mode,'aboard')
      if (to==='airship') {
        run(1,{depart:true})
        run(60+pick(160),{forward:1})
        while (sim.position.y<=10) run(20,{forward:1})
        assert.ok(sim.journey?.deck && sim.deck!.focus===1)
      } else {
        run(12+pick(24),{right:-dock.dx,forward:dock.dz})
        assert.ok(sim.velocity.length()>1)
      }
    } else if (to==='riding' || to==='walking') {
      stage(sim.vehicles.find(v=>v.kind==='camel')!.position.toArray())
      run(2)
      if (to==='riding') board()
      run(1+pick(24),{right:1})
      assert.equal(sim.mode,to==='riding'?'mounted':'walk')
    } else {
      const [x,y,z]=docks.get('inganok')!.point(-70,0,to==='falling'?36:45)
      // A wave trough can leave the walker within wading depth at y = -1.2.
      stage([x,to==='rescue' ? sim.world.contact.terrain.water('surface',x,z)!.level-1.2 : y,z])
      sim.settings.travel.free=to==='free'
      run(1+pick(to==='rescue'?21:90),{forward:1})
      if (to==='rescue') assert.equal(sim.authority,'waiting')
      if (to==='free') assert.equal(sim.mode,'free')
      if (to==='falling') assert.ok(sim.velocity.y<0 && !sim.world.contact.grounded)
    }
  }

  const path=order(pick), pairs=new Set<string>()
  run(10)
  for(let i=1;i<path.length;i++) {
    pairs.add(path[i-1]+' '+path[i])
    enter(path[i])
    check({yaw:(rand()-.5)*.02,right:rand()-.5},path[i]==='free' || path[i]==='falling' ? 60 : 6)
  }
  assert.equal(pairs.size,modes.length**2)
  assert.ok(ticks<=43200,'matrix took '+ticks)
  run(43200-ticks,{forward:1})
  console.log(pairs.size,'pairs,',saves,'reloads,',ticks,'ticks')
}

export function preview() {
  const street=start([1121.8,23,1634.3])
  const original=street.position.clone()
  street.resumeWalker()
  assert.ok(street.position.equals(original),'moved a sound street save')
  for(const position of [[1150,1.2,3000],[1021,2761,590]] as const) {
    const sim=start(position), p=sim.position, {contact}=sim.world
    sim.resumeWalker()
    const [x,,z]=position, [u,,v]=nearestQuay(x,z)
    assert.ok(Math.hypot(p.x-x,p.z-z)<=Math.hypot(x-u,z-v))
    assert.equal(p.y,contact.support('surface',p))
    assert.ok(p.y>=(contact.terrain.water('surface',p.x,p.z)?.level ?? 0))
    step(sim,{},120)
    assert.ok(sim.frame==='surface' && sim.mode==='walk' && contact.grounded && !sim.fade)
    console.log('Preview',position,'landed',p.toArray())
  }
}
