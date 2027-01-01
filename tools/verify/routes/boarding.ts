import assert from 'node:assert/strict'
import { NodeIO } from '@gltf-transform/core'
import { PerspectiveCamera,Vector3 } from 'three'
import { deck as ivory } from '../../../content/models/galley/measures.ts'
import { deck as black } from '../../../content/models/black-galley/measures.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { port } from '../../../src/regions/celephais/plan.ts'
import { cloud,docks } from '../../../src/terrain/decks.ts'
import { gangway } from '../../../src/vehicles/galley.ts'
import { RenderPose } from '../../../src/app/pose.ts'
import { Chase } from '../../../src/travel/camera.ts'
import { Controls,type Simulation } from '../../../src/travel/simulation.ts'
import { verifyLocation } from '../places/landmarks.ts'
import { find,reload,start,step } from './slice.ts'

export async function boarding() {
  const fleet=start([0,0,0]).vehicles
  assert.equal(new Set(fleet.map(v=>v.id)).size,fleet.length)
  for (const [id,model,deck] of [['celephais','galley',ivory],['dylath-leen','black-galley',black]] as const) {
    const doc=await new NodeIO().read('build/models/'+model+'.glb')
    const [x,y,z]=doc.getRoot().listNodes().find(n=>n.getName()==='gangway')!.getTranslation()
    const dock=docks.get(id)!
    const sim=start(dock.home.shore)
    const ship=sim.vehicles.find(v=>v.home===id && v.mode==='aboard')!
    const lip=sim.world.contact.crossing(ship,sim.position)!
    assert.ok(lip.distanceTo(new Vector3(...dock.point(x,0,y)))<.001,model+' gangway socket')
    assert.ok(Math.abs(gangway(ship.kind).offset-z)<.001 && ship.seat===deck)
  }
  for(const v of fleet) {
    const dock=docks.get(v.home)
    if(!dock && v.mode==='aboard') continue
    const sim=start(v.mode==='aboard' ? dock!.home.shore : v.station.toArray())
    const {contact}=sim.world
    const floor=contact.support('surface',sim.position)
    const surface=contact.floor('surface',sim.position,1.5,1.5,0)
    assert.ok(Math.abs(sim.position.y-(Number.isFinite(surface) ? surface : floor))<.005,v.id+' unsupported station '+floor)
    sim.position.y=floor
    step(sim,{act:true},55)
    assert.equal(sim.vehicle?.id,v.id,v.id+' failed to board')
    assert.equal(sim.mode,v.mode)
    const resumed=reload(sim)
    assert.equal(resumed.vehicle?.id,v.id)
    assert.ok(resumed.position.equals(sim.position) && resumed.vehicle.position.equals(sim.vehicle.position))
    for(const rider of [sim,resumed]) {
      step(rider,{act:true},55)
      assert.equal(rider.mode,'walk',v.id+' failed to dismount')
      assert.ok(!rider.vehicle && rider.world.contact.grounded && !rider.fade,v.id+' unsupported exit')
    }
    assert.ok(sim.position.equals(resumed.position),v.id+' changed landing after reload')
  }
  for (const [x,y,z] of [[0,23,-60],[-59,65,-299]]) {
    const sim=start(localToFrame(port,[x,y,z]))
    const camel=sim.vehicles.find(v=>v.kind==='camel')!
    camel.position.copy(sim.position)
    step(sim,{act:true},55)
    assert.equal(sim.vehicle,camel)
    const resumed=start(sim.position.toArray())
    resumed.vehicles.reverse()
    resumed.restore(JSON.parse(JSON.stringify(sim.snapshot())))
    assert.ok(resumed.vehicle?.kind==='camel' && resumed.vehicle.position.equals(camel.position))
    step(resumed,{act:true},55)
    assert.ok(!resumed.vehicle && Math.abs(resumed.position.y-y)<.01)
  }
  for (const id of ['celephais','giant-quarry','urg','rock-desert','sentinels','serannian']) {
    const pin=find(id)
    verifyLocation(id,'surface',pin)
    if (id==='serannian') continue // Supported by the arriving ship below.
    const sim=start(pin)
    step(sim,{},60)
    assert.ok(sim.world.contact.grounded && sim.position.distanceTo(new Vector3(...pin))<.1,id+' missed floor')
  }
  decks()
  cairn()
  for (const forward of [-1,0,1]) landing(forward)
  console.log('GLB gangways, station supports and two-way transfers passed')
}

function decks() {
  for(const id of ['celephais','baharna','dylath-leen']) {
    const sim=start(docks.get(id)!.home.shore)
    step(sim,{act:true},70)
    const v=sim.vehicle!
    // Take off from the gangway: from the foredeck the rigging can turn a flyer out over the quay.
    sim.position.copy(v.position).y+=v.seat
    sim.settings.travel.free=true
    step(sim,{rise:1},20)
    step(sim,{},50)
    sim.settings.travel.free=false
    step(sim,{},180)
    assert.ok(sim.world.contact.grounded && Math.abs(sim.position.y-v.position.y-v.seat)<.001,id+' fell through deck')
  }
  const empty=start([cloud[0]+1.5,cloud[1]+2,cloud[2]+5])
  step(empty,{},90)
  assert.ok(!empty.world.contact.grounded && empty.position.y<cloud[1]-5,'empty sky berth supports a walker')
}

function landing(forward:number) {
  const sim=start(docks.get('celephais')!.home.shore)
  step(sim,{act:true},55)
  if (forward===1) {
    const dock=docks.get('celephais')!
    step(sim,{right:-dock.dx,forward:dock.dz},44)
    step(sim,{},50)
    assert.ok(sim.vehicle!.position.distanceTo(sim.vehicle!.station)>4)
  }
  const last=sim.position.clone()
  for (let i=0;i<55;i++) {
    step(sim,{depart:i===0})
    assert.ok(last.distanceTo(sim.position)<.16,'jump at castoff')
    last.copy(sim.position)
  }
  const j=sim.journey!, v=sim.vehicle!, c=Object.assign(new Controls(),{forward,sprint:true})
  const previous=new RenderPose(), pose=new RenderPose(), chase=new Chase([]), camera=new PerspectiveCamera()
  const feet=new Vector3()
  let saved:Simulation
  sim.world.events.on('event',e=>{ if(e.name==='arrival') saved=reload(sim) })
  while(sim.journey) {
    previous.read(sim,chase,camera)
    sim.step(c)
    if (j.distance<j.route.length-1) continue
    pose.read(sim,chase,camera)
    pose.interpolate(previous,.5)
    assert.ok(pose.position.distanceTo(sim.position)<.15,'passenger interpolation cut')
  }
  feet.copy(j.deck!.feet).applyAxisAngle(new Vector3(0,1,0),v.yaw).add(v.position)
  assert.ok(!forward || Math.abs(j.deck!.feet.z)>14,'did not reach end of ship')
  assert.ok(saved!.position.distanceTo(feet)<.001,'arrival snapshot lost passenger')
  step(saved!,{},120)
  step(sim,{},120)
  assert.ok(sim.position.distanceTo(feet)<.01 && sim.position.equals(saved!.position),'landing moved after reload')
  if (!forward) {
    // The voyage ends on the foredeck: go aft by the starboard aisle, past the mast, to the gangway.
    const gangwayZ=cloud[2]-gangway('galley').offset
    sim.yaw=0
    step(sim,{right:1},15)
    step(sim,{},13)
    for(let i=0;i<600 && sim.position.z<gangwayZ;i++) step(sim,{forward:-1})
    step(sim,{},13)
    step(sim,{right:-1},15)
    step(sim,{},13)
    assert.ok(sim.world.contact.grounded && sim.position.distanceTo(new Vector3(cloud[0],cloud[1],gangwayZ))<1,'missed sky quay')
    for(const side of [-1,1]) {
      const walk=reload(sim)
      walk.yaw=0
      step(walk,{right:side},150)
      step(walk,{},14)
      assert.ok(walk.world.contact.grounded && (walk.position.x-cloud[0])*side>7,'sky gangway blocked')
      step(walk,{right:-side},150)
      step(walk,{},14)
      assert.ok(walk.world.contact.grounded && walk.position.distanceTo(sim.position)<.5,'sky deck unreachable')
    }
    const quay=start([cloud[0]+4.1,cloud[1],cloud[2]])
    quay.restore(sim.snapshot())
    step(quay,{depart:true},55)
    assert.ok(!quay.journey && quay.world.contact.grounded,'cast off through rail')
    step(sim,{depart:true},55)
    assert.ok(sim.snapshot().journey?.reverse)
    while (sim.journey) step(sim,{forward:-1})
    assert.ok(sim.deck!.feet.z>14)
    const p=sim.position.clone()
    step(sim,{act:true},10)
    assert.ok(sim.mode==='walk' && sim.world.contact.grounded && p.distanceTo(sim.position)<.2,'trapped at stern')
  }
}

function cairn() {
  const calls:string[]=[]
  const track=(sim:Simulation)=>sim.world.events.on('event',e=>{if(e.site==='sentinels') calls.push(e.name)})
  const sim=start(find('sentinels'))
  track(sim)
  step(sim,{act:true},56)
  step(sim,{rise:1},30)
  const bird=reload(sim)
  track(bird)
  assert.equal(bird.vehicle?.home,'sentinels')
  assert.ok(bird.spread===sim.spread && bird.spread>0)
  step(bird,{rise:1},370)
  assert.deepEqual(calls,['wing-rush','phosphorescence','flight'])
  assert.ok(bird.vehicle!.position.y-sim.position.y>100)
}
