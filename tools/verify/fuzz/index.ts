import assert from 'node:assert/strict'
import { heavy } from '../../heavy.ts'
import { BoxGeometry, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { EventBus } from '../../../src/core/events.ts'
import { frames, type FrameId } from '../../../src/core/frames.ts'
import { random } from '../../../src/core/random.ts'
import { newGame } from '../../../src/core/save.ts'
import { mappedPlace } from '../../../src/routes/places.ts'
import { Contact, wade } from '../../../src/travel/collision.ts'
import { Controls, dt, Simulation, type World } from '../../../src/travel/simulation.ts'
import { terrain,find } from '../world/fields.ts'
import { grids } from '../../../src/terrain/field.ts'
import { docks } from '../../../src/terrain/decks.ts'
import { flat } from '../../../src/terrain/index.ts'
import { offset } from '../../../src/routes/threshold/way.ts'
import { terrace } from '../../../src/terrain/decks.ts'
import { hazards } from './terrain.ts'
import { live } from './live.ts'

const world: World = {
  routes:[],find,events:new EventBus(),contact:new Contact(terrain,[]),
  residence:{ pin:() => () => {},collisionReady:() => true },
}
function start(frame: FrameId,x: number,z: number,w={...world,contact:new Contact(terrain,[])}) {
  const position = new Vector3(x,frame==='void' ? 0 : w.contact.terrain.sample(frame,x,z).height,z).toArray()
  const settings = newGame(frame,{ position,forward:[0,0,-1],up:[0,1,0] }).settings
  return new Simulation(w,settings,frame,position)
}

function collision() {
  const solid = {
    origin:[0,0,0] as const, yaw:0, frame:'surface' as const, radius:20,
    colliders:[
      new MeshBVH(new BoxGeometry(.02,30,30).translate(4,0,0)),
      new MeshBVH(new BoxGeometry(3,.5,2).translate(0,.25,-2)),
      new MeshBVH(new BoxGeometry(3,.55,2).translate(0,.275,2)),
    ],
  }
  const contact = new Contact(flat,[solid])
  const p = new Vector3(), v = new Vector3(55,0,0)
  for (let i=0; i<20; i++) contact.move('surface',p,v,dt,true)
  assert.ok(p.x>3.5 && p.x<3.7,'flight through thin wall '+p.x)
  const reach = contact.boom('surface',new Vector3(0,1,0),new Vector3(1,0,0),12)
  assert.ok(reach>=3.6 && reach<3.7,'camera wall')
  for (const sign of [-1,1]) {
    p.setScalar(0)
    for (let i=0; i<40; i++) contact.move('surface',p,v.set(0,-.2,sign*3.2),dt,false)
    if (sign<0) assert.ok(p.z<-1.9 && Math.abs(p.y-.5)<.001,'failed step '+p.toArray())
    else assert.ok(p.z<1 && p.y<.01,'climbed tall step '+p.toArray())
  }
  const c = new Controls()
  c.right = 1
  const sim = start('surface',0,0,{ ...world,contact })
  for (let i=0; i<12/dt; i++) sim.step(c)
  assert.equal(sim.frame,'surface')
  assert.ok(sim.position.x>3.5 && sim.position.x<3.7,'wall did not hold')
  c.right = -1
  for (let i=0; i<120; i++) sim.step(c)
  assert.ok(sim.position.x<0,'could not walk away from wall')
  const cliff = start('surface',0,0,{ ...world,contact:new Contact({
    ...flat,sample:(frame,x,z) => ({ ...flat.sample(frame,x,z),height:x< -1 ? 30 : 0 }),
  },[]) })
  for (let i=0; i<12/dt; i++) cliff.step(c)
  assert.equal(cliff.frame,'surface')
  assert.ok(cliff.position.x>=-1 && cliff.position.x<-.9)
  const walls = [-.47,.47].flatMap(d => [
    new MeshBVH(new BoxGeometry(.02,4,2).translate(d,1,0)),
    new MeshBVH(new BoxGeometry(2,4,.02).translate(0,1,d)),
  ])
  const trapped = start('surface',0,0,{ ...world,contact:new Contact(flat,[{ ...solid,colliders:walls }]) })
  for (let i=0; i<2/dt; i++) trapped.step(c)
  assert.equal(trapped.frame,'surface')
  assert.ok(trapped.position.x<-.8 && trapped.position.x>-8,'no nearby recovery '+trapped.position.toArray())
  // A solid streaming in around the walker must preserve the approach across reload.
  const prior=start('surface',1.5,0,{ ...world,contact:new Contact(flat,[]) })
  prior.step(new Controls())
  const restored=start('surface',0,0,{ ...world,contact:new Contact(flat,[{ ...solid,colliders:walls }]) })
  restored.restore(prior.snapshot())
  c.right=0
  c.forward=1
  for (let i=0; i<2/dt; i++) restored.step(c)
  assert.ok(restored.position.x===1.5 && restored.position.z< -1,'lost last sound ground '+restored.position.toArray()+' from '+prior.position.toArray())
  console.log('Half-metre tread, high ledge, thin wall, camera boom, open cliff and enclosed recovery passed')
}

function coast() {
  const [x,,z] = find('inganok')
  const c = new Controls()
  for (const [east,north] of [[1,0],[1,-.3]]) {
    let walk = start('surface',x,z)
    c.right = east
    c.forward = north
    c.sprint = true
    let slow = Infinity, max = 0, edge:Vector3 | undefined, end:Vector3 | undefined
    for (let i=0; i<2030; i++) {
      if (i===1500) {
        const resumed = start('surface',walk.position.x,walk.position.z)
        resumed.restore(walk.snapshot())
        walk = resumed
      }
      walk.step(c)
      const p = walk.position, depth = terrain.water('surface',p.x,p.z)!.level-p.y
      if (depth>.6 && depth<1.1) slow = Math.min(slow,walk.speed)
      if (depth>1.1 && !edge) edge = p.clone()
      max = Math.max(max,depth)
      // Held in a corner of the harbour water, the walker is carried back to a dry shore.
      if (walk.authority==='waiting') {
        end = p.clone()
        for (let n=0; n<200 && walk.authority==='waiting'; n++) walk.step(c)
        const { x,y,z } = walk.position
        assert.equal(walk.authority,'player')
        assert.ok(terrain.water('surface',x,z)!.level<=y,'not carried to dry ground '+[x,y,z])
        break
      }
      assert.ok(walk.frame==='surface' && !walk.fade && walk.mode==='run',
        'left the wade '+JSON.stringify({east,north,i,p,depth,frame:walk.frame,fade:walk.fade,mode:walk.mode}))
    }
    end ??= walk.position
    // The swell moves the level about a walker who stands at the limit.
    assert.ok(max>1.14 && max<=wade+.002 && slow<4,'wading speed or depth '+[slow,max])
    assert.ok(edge && edge.distanceTo(end)>2,'did not slide along shore')
    console.log('Inganok wading',max,'m, sliding',edge.distanceTo(end),'m')
  }
  c.sprint = false
  c.right = c.forward = 0
  // A quay whose bank still shelves under wading depth: the channel beside Sona-Nyl's is dredged deep.
  const quay = docks.get('celephais')!
  const foot = new Vector3(...quay.point(35.5,2.811))
  foot.y = terrain.sample('surface',foot.x,foot.z).height
  const origin = foot.clone()
  const v = new Vector3(quay.dx+quay.dz,-.1,quay.dz-quay.dx).multiplyScalar(3)
  world.contact.grounded = true
  world.contact.move('surface',foot,v,dt,false,true)
  assert.ok(foot.distanceTo(origin)>.04 && foot.y===terrain.sample('surface',foot.x,foot.z).height,
    'quay slide left feet under the bank')
  const dock = docks.get('inganok')!
  for (const stepOff of [false,true]) {
    const p = new Vector3(...dock.point(stepOff ? -480 : -8))
    const sim = start('surface',p.x,p.z)
    sim.position.copy(p).y += stepOff ? 2 : 4
    if (stepOff) {
      sim.vehicle = sim.vehicles.find(v => v.home==='inganok' && v.kind==='galley')!
      sim.vehicle.position.copy(p)
      sim.mode = 'aboard'
      // The ship sets its passenger on the foredeck first.
      sim.step(c)
      c.act = true
    }
    let peak = 0
    for (let i=0; i<180; i++) {
      const old = sim.position.clone()
      sim.step(c)
      assert.equal(sim.frame,'surface')
      if (old.distanceTo(sim.position)>2) assert.equal(sim.fade,1)
      peak = Math.max(peak,sim.fade)
    }
    // A ship is left only at a berth: in open water the key does nothing.
    if (stepOff) {
      assert.ok(!peak && sim.mode==='aboard' && sim.vehicle,'left a ship in open water')
      continue
    }
    assert.ok(peak===1 && !sim.fade && sim.mode==='walk' && !sim.vehicle)
    assert.ok(sim.position.y>=0 && sim.world.contact.grounded)
    assert.ok(sim.position.distanceTo(p)<13 && sim.ground==='planks','missed quay')
  }
  for (const [frame,[x,,z]] of [['moon',[175,0,0]],['underworld',find('sterile-lake')]] as const) {
    const fall = start(frame,x,z)
    fall.position.y = 4
    for (let i=0; i<200 && fall.fade<.25; i++) fall.step(c)
    assert.equal(fall.authority,'waiting')
    const resumed = start(frame,x,z)
    resumed.position.copy(fall.position)
    resumed.restore(JSON.parse(JSON.stringify(fall.snapshot())))
    for (let i=0; i<90; i++) resumed.step(c)
    const dry = resumed.position.clone()
    assert.ok(dry.y>=0 && resumed.world.contact.grounded && resumed.fade===0)
    for (let i=0; i<600; i++) resumed.step(c)
    assert.ok(resumed.frame===frame && dry.equals(resumed.position),'slid back into '+frame+' water')
  }
  console.log('Falls, disembarkation and mid-fade reload onto stable shores passed')
}

function fuzz(frame: FrameId) {
  assert.ok(frame in frames)
  const rng = random('p1d/'+frame)
  const c = new Controls()
  const begin = performance.now()
  const batches: number[] = []
  let steps = 0, recovered = 0
  for (let i=0; i<500; i++) {
    const g = frame==='threshold' || frame==='void' ? grids.surface : grids[frame]
    let sim: Simulation
    do {
      const x = frame==='threshold' ? (rng()-.5)*5 : (1-2*rng())*g.minX
      const z = frame==='threshold' ? 300*rng() : (1-2*rng())*g.minZ
      sim = start(frame,x,z)
    } while (!Number.isFinite(sim.position.y))
    const old = new Vector3(), origin = sim.position.clone()
    c.forward = 1
    c.pitch = c.yaw = c.right = c.rise = 0
    c.sprint = false
    sim.settings.travel.free = frame==='void' || i%3===0
    let distance = 0
    // Against a single wall the player remains in control. Try the other ways out.
    for (let t=0; t<1440; t++) {
      if (t>=720) {
        if (distance>1) break
        c.forward = t<960 ? -1 : 0
        c.right = t<960 ? 0 : t<1200 ? 1 : -1
        if (sim.settings.travel.free) c.rise = 1
      }
      sim.step(c)
      if (sim.mode==='waking') {
        recovered++
        for (let w=0; w<60; w++) sim.step(c)
        assert.equal(sim.frame,'threshold')
        assert.ok(sim.position.distanceTo(new Vector3(...mappedPlace('deeper-slumber')))<.1)
        break
      }
      distance = Math.max(distance,Math.hypot(sim.position.x-origin.x,sim.position.z-origin.z))
      if (t===1439) assert.ok(distance>1,frame+' sustained input made no progress '+JSON.stringify({i,origin,distance,p:sim.position,mode:sim.mode}))
    }
    sim = start(frame,origin.x,origin.z)
    sim.settings.travel.free = frame==='void' || i%3===0
    const before = performance.now()
    for (let t=0; t<60/dt; t++) {
      if (t%31===0) {
        c.forward = rng()*2-1
        c.right = rng()*2-1
        c.rise = rng()*2-1
        c.sprint = rng()>.4
        c.jump = (t/31+i)%5===0
        c.yaw = (rng()-.5)*.14
        c.pitch = (rng()-.5)*.04
        if (rng()<.04 && frame!=='void') sim.settings.travel.free = !sim.settings.travel.free
      }
      old.copy(sim.position)
      const drifting = sim.authority==='waiting', pressed = sim.snapshot().motion!.stuck
      const was = sim.frame
      sim.step(c)
      // The stair of the Gate walks into the wood and back: the same step, in the other frame's measure.
      const walked = frame==='threshold' && was!==sim.frame && (sim.frame==='surface' || sim.frame==='threshold')
      if (walked) old.addScaledVector(offset,was==='threshold' ? 1 : -1)
      const { x,y,z } = sim.position
      if (sim.mode==='waking') {
        for (let w=0; w<60; w++) sim.step(c)
        assert.equal(sim.frame,'threshold')
        assert.ok(sim.position.distanceTo(new Vector3(...find('deeper-slumber')))<.1,JSON.stringify({frame,i,t,p:sim.position,mode:sim.mode}))
        sim = start(frame,origin.x,origin.z)
        sim.settings.travel.free = frame==='void' || i%3===0
        t--
        continue
      }
      const here = frame==='threshold' && sim.frame==='surface' ? sim.frame : frame
      const ground = terrain.sample(here,x,z)
      // A fall in the sunset city ends on its terrace, which is masonry and no terrain.
      const home = here==='sunset' && sim.dark && sim.fade===1 && sim.position.distanceTo(new Vector3(...terrace))<.1
      // Wedged between two walls for most of a second, the walker is set back on open footing.
      const freed = pressed>.55 && sim.snapshot().motion!.stuck===0 && old.distanceTo(sim.position)<16 && sim.world.contact.clear(here,sim.position)
      const landed = (drifting || sim.dark) && sim.fade===1 && sim.authority==='player' &&
        y===sim.world.contact.ground(here,sim.position).height && (terrain.water(here,x,z)?.level ?? -Infinity)<=y
      const waiting = sim.authority==='waiting' && sim.mode==='walk' && (sim.dark || !!terrain.water(here,x,z))
      if (!(sim.frame===here && y>=ground.height-.0001 && (landed || home || freed || old.distanceTo(sim.position)<1.5) &&
        (sim.authority==='player' || waiting) && Number.isFinite(sim.facing))) {
        throw new Error(JSON.stringify({ frame,i,t,old,p:sim.position,mode:sim.mode,ground }))
      }
      steps++
    }
    batches.push((performance.now()-before)/(60/dt))
    c.forward = c.right = c.rise = 0
    // Nothing is heard while a dream breaks: the way back to the Gate is there as soon as it has.
    for (let n=0; n<400 && sim.breakProgress!==undefined; n++) sim.step(c)
    c.wake = true
    for (let n=0; n<62; n++) sim.step(c)
    assert.equal(sim.frame,'threshold')
    assert.ok(sim.position.distanceTo(new Vector3(...mappedPlace('deeper-slumber')))<.1)
  }
  const worst = Math.max(...batches)
  assert.ok(worst<=1.5)
  console.log(frame,500-recovered,'progressed,',recovered,'recovered,',steps,'steps, 500 Gate returns, elapsed ms',Math.round(performance.now()-begin),
    'worst batch ms/step',+worst.toFixed(5))
}

const selected = process.argv.slice(2)
if (selected[0]==='slice') {
  using _slot = await heavy()
  const {slice}=await import('./slice.ts')
  slice(selected[1])
} else {
  const ids = selected.length ? selected : Object.keys(frames)
  {
    using slot = await heavy()
    collision()
    hazards()
    for (const id of ids) {
      await slot.next()
      fuzz(id as FrameId)
    }
    await slot.next()
    coast()
  }
  if (ids.includes('surface')) await live()
}
