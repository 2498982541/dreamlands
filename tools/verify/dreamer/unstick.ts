import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import type { FrameId, Vec3 } from '../../../src/core/frames.ts'
import { docks, terrace } from '../../../src/terrain/decks.ts'
import { find, start, step } from '../routes/slice.ts'

function free(frame:FrameId,position:Vec3,name:string) {
  const sim=start(position,frame)
  step(sim,{},30)
  const from=sim.position.clone()
  sim.unstick()
  assert.equal(sim.authority,'waiting',name+' found no way out')
  step(sim,{},120)
  assert.deepEqual([sim.authority,sim.dark],['player',false],name)
  const to=sim.position.clone(), moved=Math.hypot(to.x-from.x,to.z-from.z)
  step(sim,{},60)
  assert.ok(sim.position.distanceTo(to)<.5,name+' does not stand')
  // Somewhere to walk to: at least one of the four ways carries on for a few paces.
  const reach=[0,1,2,3].map(i=>{
    const walker=start(to.toArray(),frame)
    walker.yaw=i*Math.PI/2
    step(walker,{forward:1},60)
    return Math.hypot(walker.position.x-to.x,walker.position.z-to.z)
  })
  assert.ok(moved>=4.9 && Math.max(...reach)>2,`${name} moved ${moved} reach ${reach}`)
  console.log('Unstuck',name,moved.toFixed(1),'m')
}

const at=(id:string,dy=0):Vec3=>{ const [x,y,z]=find(id); return [x,y+dy,z] }
free('surface',at('ulthar'),'ulthar')
free('surface',at('dylath-leen'),'dylath-leen')
free('surface',at('celephais'),'celephais')
free('surface',at('ulthar',-6),'under the ground at ulthar')
free('surface',at('inganok'),'inganok')
free('moon',at('moon-city'),'moon-city')
free('threshold',at('deeper-slumber'),'threshold')
free('underworld',at('gug-city'),'gug-city')
free('sunset',terrace,'sunset terrace')

// Inside a wall or a house.
{
  const sim=start(at('dylath-leen')), {contact}=sim.world
  const q=new Vector3(), [x,y,z]=at('dylath-leen')
  let walls=0
  for(let i=0;i<4000 && walls<3;i++) {
    q.set(x+(i%63)*2-62,y,z+Math.floor(i/63)*2-62)
    q.y=contact.support('surface',q)
    if (Number.isFinite(q.y) && !contact.clear('surface',q) && (contact.terrain.water('surface',q.x,q.z)?.level ?? -Infinity)<q.y)
      free('surface',q.toArray(),'inside a wall '+ ++walls), i+=200
  }
  assert.ok(walls,'no wall found to stand in')
}

// Aboard, the ship goes to open water near by and can still be sailed.
{
  const sim=start(docks.get('dylath-leen')!.home.shore)
  step(sim,{act:true},55)
  step(sim,{forward:1},600)
  const from=sim.position.clone()
  sim.unstick()
  step(sim,{},120)
  assert.ok(sim.mode==='aboard' && sim.authority==='player')
  const moved=Math.hypot(sim.position.x-from.x,sim.position.z-from.z)
  assert.ok(moved>=15 && moved<300,'ship moved '+moved)
  // Near a quay the hull only slides, so try every heading.
  const reach=Math.max(...[0,1,2,3,4,5,6,7].map(i=>{
    sim.yaw=i*Math.PI/4
    const at=sim.position.clone()
    step(sim,{forward:1},300)
    return sim.position.distanceTo(at)
  }))
  assert.ok(reach>20,'ship is aground after the rescue')
  console.log('Unstuck ship',moved.toFixed(1),'m, then sailed',reach.toFixed(0),'m')
}

// High on the bird: it comes down beside them, and not before the black is closed.
{
  const sim=start(at('ulthar')), {contact}=sim.world
  const bird=sim.vehicles.find(v=>v.kind==='shantak')!
  sim.vehicle=bird
  sim.mode='flying'
  sim.position.y+=150
  bird.position.copy(sim.position).y-=bird.seat
  sim.unstick()
  const high=bird.position.clone()
  for(let i=0;i<120 && sim.authority==='waiting';i++) {
    step(sim,{},1)
    if (!bird.position.equals(high)) assert.equal(sim.fade,1,'bird moved in sight')
  }
  assert.deepEqual([sim.mode,sim.vehicle],['walk',undefined])
  const height=bird.position.y-contact.support('surface',bird.position), beside=bird.position.distanceTo(sim.position)
  assert.ok(Math.abs(height)<.1 && beside<12,`bird ${height} m up, ${beside} m off`)
  console.log('Unstuck from the bird, which stands',beside.toFixed(1),'m off')
}

// Between the worlds there is no ground: the mount is under the traveller again.
{
  const sim=start([1480,800,0],'void')
  sim.unstick()
  step(sim,{},120)
  assert.ok(sim.mode==='flying' && sim.authority==='player' && !sim.dark)
  console.log('Unstuck in the void, mounted')
}

// Both the casting-off wait and the crossing belong to the passage.
{
  const sim=start(docks.get('dylath-leen')!.home.shore)
  step(sim,{act:true},55)
  sim.depart()
  const journey=sim.journey!
  assert.equal(sim.authority,'waiting')
  const waiting=sim.snapshot()
  sim.unstick()
  assert.deepEqual(sim.snapshot(),waiting)
  step(sim,{},180)
  assert.equal(journey.active,true)
  const crossing=sim.snapshot()
  sim.unstick()
  assert.deepEqual(sim.snapshot(),crossing)
  console.log('Unstick leaves a pending or active passage in control')
}
