import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { docks } from '../../../src/terrain/decks.ts'
import { Controls, dt, type Simulation } from '../../../src/travel/simulation.ts'
import { find,step,terrain,reload,start } from './slice.ts'

const c = new Controls()
function board(id:string) {
  const sim = start(docks.get(id)!.home.shore)
  assert.equal(sim.snapshot().fleet,undefined)
  c.act = true
  for (let i=0; i<55; i++) sim.step(c)
  assert.equal(sim.vehicle!.home,id)
  return sim
}
export function harbours() {
  const dock = docks.get('celephais')!
  const { contact } = start(dock.point(0)).world
  const p = new Vector3(...dock.point(40,4))
  p.y = terrain.sample('surface',p.x,p.z).height
  const v = new Vector3(dock.dz,0,-dock.dx).multiplyScalar(3.2)
  for (let i=0; i<90; i++) contact.move('surface',p,v,dt,false)
  assert.ok((p.z-dock.z)*dock.dx-(p.x-dock.x)*dock.dz>=2.80,'entered low quay from side')
  p.set(...dock.point(20))
  p.y = terrain.sample('surface',p.x,p.z).height
  assert.equal(contact.ground('surface',p).height,p.y)
  assert.ok(p.y< -2)
  v.set(0,12,0)
  for (let i=0; i<30; i++) contact.move('surface',p,v,dt,true)
  assert.ok(Math.abs(p.y+1.96-.35)<.002,'passed through underside')

  for (const [from,to] of [['thran','hlanith'],['hlanith','thran']]) {
    let sim = board(from)
    c.harbour = to
    let saves = 0
    for (let i=0; i<12000; i++) {
      sim.step(c)
      if (!sim.harbour) break
      if (i%1100===0 && sim.position.y>4 && sim.position.y<17) {
        sim = reload(sim)
        saves++
      }
    }
    const target = docks.get(to)!
    assert.ok(saves>=3 && sim.mode==='aboard' && !sim.harbour && Math.hypot(sim.vehicle!.position.x-target.x,sim.vehicle!.position.z-target.z)<1,
      'lost river course to '+to)
  }

  const sim = board('baharna')
  const black = sim.vehicles.find(v => v.kind==='black')!
  c.harbour = 'dylath-leen'
  sim.step(c)
  assert.ok(black.position.equals(black.station),'crew order displaced black galley')
  const entry = sim.world.routes.find(r=>r.mode==='dive')!.segments[0].entry.position
  sim.position.set(...entry)
  sim.vehicle!.position.copy(sim.position).y -= 2
  c.depart = true
  for (let i=0; i<1200; i++) sim.step(c)
  assert.equal(sim.mode,'walk')
  const resumed = reload(sim)
  c.depart = true
  for (let i=0; i<1200; i++) resumed.step(c)
  assert.equal(resumed.vehicle!.home,'baharna')
  assert.equal(resumed.vehicles.filter(v => v.position.distanceTo(resumed.vehicle!.position)<4).length,1)
  const inbound=board('celephais'), port=docks.get('andahad')!
  inbound.vehicle!.position.set(...port.point(-12,68))
  inbound.position.copy(inbound.vehicle!.position).y+=inbound.vehicle!.seat
  sail(inbound,port.id)
  visitors()
  surface(false)
  surface(true)
  console.log('Quay side, underside, seabed, both river directions, berth and dive reload passed')
}

function sail(sim:Simulation,id:string) {
  step(sim,{harbour:id})
  assert.equal(sim.harbour,id)
  for(let i=0;sim.harbour;i++) {
    assert.ok(i<35000,'stalled toward '+id)
    sim.step(c)
  }
  const dock=docks.get(id)!
  const {socket}=dock.visitor ?? dock.home
  assert.ok(sim.vehicle!.position.distanceTo(new Vector3(...socket))<.15)
}

function visitors() {
  for (const [from,to,passage] of [
    ['dylath-leen','celephais','celephais-serannian'], ['baharna','celephais','celephais-serannian'],
    ['celephais','dylath-leen','black-galley'],
  ]) {
    const dock=docks.get(to)!
    const sim=board(from)
    sail(sim,dock.id)
    const home=sim.vehicles.find(v=>v.home===dock.id && v.mode==='aboard')!
    assert.ok(home.position.equals(home.station),'scripted galley displaced')
    step(sim,{act:true},55)
    assert.equal(sim.mode,'walk')
    const dir=new Vector3()
    for(const p of [...dock.visitor!.via,dock.home.shore]) {
      const target=new Vector3(...p)
      for(let i=0;dir.subVectors(target,sim.position).length()>.11;i++) {
        assert.ok(i<1300 && sim.world.contact.grounded,'lost cross pier')
        dir.normalize()
        step(sim,{right:dir.x,forward:-dir.z})
      }
      step(sim,{},14)
    }
    step(sim,{act:true},55)
    assert.equal(sim.vehicle,home)
    step(sim,{depart:true},55)
    assert.equal(sim.journey?.route.id,passage)
  }
}

function surface(free:boolean) {
  const [x,,z]=find('sunken-city')
  let sim=start([x,2,z])
  step(sim,{act:true},55)
  const boat=sim.vehicle!
  step(sim,{depart:true},1200)
  assert.equal(sim.snapshot().diving,boat.id)
  if (free) {
    sim.settings.travel.free=true
    step(sim,{rise:1,forward:-1},88)
    step(sim,{},140)
    assert.equal(sim.snapshot().diving,undefined)
    sim.position.copy(boat.position).y+=2
    sim.settings.travel.free=false
    step(sim,{},5)
    step(sim,{act:true},55)
  } else {
    step(sim,{depart:true})
    const before=new Vector3()
    while(sim.journey) {
      before.copy(sim.position)
      sim.step(c)
      assert.ok(before.distanceTo(sim.position)<.11,'cut returning to deck')
    }
  }
  assert.equal(sim.vehicle,boat)
  sail(sim,'baharna')
  step(sim,{act:true},55)
  assert.equal(sim.mode,'walk')
  sim=reload(sim)
  assert.equal(sim.snapshot().diving,undefined)
  sim.position.set(...docks.get('baharna')!.point(-48,0,5))
  step(sim,{},500)
  assert.ok(sim.position.y>=0 && sim.world.contact.grounded && !sim.fade,'dive immunity leaked ashore')
}
