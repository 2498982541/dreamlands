import assert from 'node:assert/strict'
import { BoxGeometry, PerspectiveCamera, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { EventBus } from '../../../src/core/events.ts'
import { newGame } from '../../../src/core/save.ts'
import { flat } from '../../../src/terrain/index.ts'
import { Chase } from '../../../src/travel/camera.ts'
import { Contact } from '../../../src/travel/collision.ts'
import { Controls, dt, pace, Simulation } from '../../../src/travel/simulation.ts'
import { find, reload, residence, start, step } from '../routes/slice.ts'

function course(drop=0,boxes:BoxGeometry[]=[]) {
  const terrain={...flat,sample(frame:Simulation['frame'],x:number,z:number) {
    return {...flat.sample(frame,x,z),height:z<0 ? -drop : 0,ground:z<.1 ? 'snow' : 'stone'}
  }}
  const contact=new Contact(terrain,[{frame:'surface',origin:[0,0,0],yaw:0,radius:20,
    colliders:boxes.map(box=>new MeshBVH(box))}])
  const world={find,residence,contact,events:new EventBus(),routes:[]}
  const state=newGame('surface',{position:[0,0,0],forward:[0,0,-1],up:[0,1,0]})
  const sim=new Simulation(world,state.settings,'surface',state.pose.position)
  const sounds:{time:number;ground:string;strength:number}[]=[]
  world.events.on('footstep',e=>{
    assert.ok(contact.grounded)
    assert.ok(!sounds.length || sim.time-sounds.at(-1)!.time>=.3-1e-8)
    sounds.push({...e,time:sim.time})
  })
  step(sim)
  return {sim,sounds,contact}
}

for(const speed of [0,pace.walk,pace.run]) {
  const {sim,sounds,contact}=course()
  const c=new Controls()
  if (speed) {
    c.forward=1
    c.sprint=speed===pace.run
    step(sim,c,90)
  }
  const z=sim.position.z
  sounds.length=0
  c.jump=true
  let peak=0,seconds=0
  for(let i=0;i<70;i++) {
    sim.step(c)
    seconds+=dt
    peak=Math.max(peak,sim.position.y)
    if (i===0) assert.ok(sim.velocity.y>4 && !contact.grounded)
    if (contact.grounded) break
    assert.equal(sounds.length,0)
    assert.ok(Math.abs(sim.velocity.z+speed)<.001)
    if (i===34) c.jump=true
  }
  const distance=z-sim.position.z
  assert.ok(contact.grounded && Math.abs(peak-1.1)<.025 && Math.abs(seconds-.65)<.025)
  assert.ok(Math.abs(distance-speed*seconds)<.001)
  assert.equal(sounds.length,1)
  sim.step(c)
  assert.ok(sim.velocity.y>4,'missed buffered jump')
  console.log('Jump',speed,'m/s for',seconds,'s,',peak,'high',distance,'forward, buffered take-off',sim.velocity.y)
}

for(const drop of [.5,2,5]) for(const jump of [false,true]) {
  const {sim,contact}=course(drop)
  sim.position.z=9
  const c=Object.assign(new Controls(),{forward:1,sprint:true})
  while(sim.position.z>.2) sim.step(c)
  c.jump=jump
  do {
    sim.step(c)
    assert.ok(!sim.dark && sim.breakProgress===undefined && sim.time<4)
    assert.ok(Math.abs(sim.velocity.z+pace.run)<.001)
  } while(sim.position.z>0 || !contact.grounded)
  assert.equal(sim.position.y,-drop)
}

// Time alone must never break the dream, even if caught against a steep face.
{
  const {sim}=course(2)
  step(sim,{jump:true,forward:1},8)
  const state=sim.snapshot()
  state.motion!.flight!.time=4
  sim.restore(state)
  step(sim,{forward:1},60)
  assert.ok(sim.world.contact.grounded && sim.position.y===-2 && !sim.dark)
}

for(const drop of [3,12,70]) {
  const {sim,sounds,contact}=course(drop)
  const c=Object.assign(new Controls(),{forward:1})
  sim.position.z=.9
  while(contact.grounded) sim.step(c)
  for(let i=0;i<5;i++) sim.step(c)
  c.jump=true
  sim.step(c)
  assert.ok(sim.velocity.y>4,'no grace at edge')
  sounds.length=0
  for(let i=0;i<360 && (drop===70 ? sim.fade<1 : !contact.grounded);i++) {
    sim.step(c)
    if (!contact.grounded) assert.equal(sounds.length,0)
  }
  if(drop===70) {
    assert.ok(sim.dark && sim.fade===1 && sim.position.z>.6 && sim.position.y===0)
    assert.equal(sounds.length,0)
  } else {
    assert.equal(sounds.length,1)
    assert.equal(sounds[0].ground,'snow')
    assert.equal(sounds[0].strength>1.7,drop>5)
  }
}

for (const height of [.92,1,2.4]) {
  const {sim,contact}=course(0,[new BoxGeometry(4,height,.12).translate(0,height/2,-1.7)])
  const c=Object.assign(new Controls(),{forward:1,sprint:true,jump:true})
  sim.velocity.z=-7.8
  for(let i=0;i<100;i++) {
    sim.step(c)
    assert.ok(contact.clear('surface',sim.position),'in rail '+sim.position.toArray())
  }
  assert.equal(sim.position.z<-3,height<=1,'rail '+height+' at '+sim.position.z)
}
const gate=start([0,-10,40],'threshold')
const times:number[]=[]
gate.world.events.on('footstep',()=>times.push(gate.time))
for(const sprint of [false,true]) {
  times.length=0
  step(gate,{forward:-1,sprint},300)
  const period=(times.at(-1)!-times[1])*2/(times.length-2)
  assert.ok(Math.abs(period-(sprint ? .78 : .94))<.02,'treads '+period)
  console.log('Gate',times.length,'plants in five seconds, cycle',period)
}
const descent=start([1186.64,47.15039,1642.764])
descent.yaw=Math.atan2(.514,-.857)
step(descent,{},30)
for(let i=0;i<640;i++) {
  step(descent,{forward:1,sprint:true})
  assert.ok(descent.world.contact.grounded,'lost a Celephais stair at '+descent.position.toArray())
}
assert.equal(descent.position.y,23)

const ascent=start([288,8000,-48])
step(ascent,{forward:1,sprint:true},650)
assert.ok(ascent.position.y>=8024 && ascent.position.z<-117,'stalled at a Serannian landing')

const sky=start([247,8024,-121])
step(sky,{forward:1},898)
sky.yaw=Math.PI/4
step(sky,{forward:1},660)
assert.equal(sky.position.y,8024)
const edge=sky.position.clone()
step(sky,{forward:1,jump:true},90)
assert.ok(sky.position.y<8019 && sky.velocity.y<0)
const resumed=reload(sky)
const cues:string[]=[]
sky.world.events.on('sound',e=>cues.push(e.name))
const chase=new Chase([]), camera=new PerspectiveCamera(), eye=new Vector3()
for(let i=0;i<90 && sky.breakProgress===undefined;i++) {
  step(sky,{yaw:.01})
  step(resumed,{yaw:.01})
  chase.step(sky,true)
}
assert.ok(sky.breakProgress!==undefined && sky.snapshot().motion!.flight!.peak-sky.position.y>40 && sky.snapshot().motion!.flight!.time<3)
chase.apply(sky,camera,eye)
const held=eye.clone(), height=sky.position.y
const ignored={yaw:.2,pitch:.4,forward:1,jump:true,wake:true,act:true}
for(let i=0;i<78;i++) {
  step(sky,ignored)
  step(resumed)
  chase.step(sky,true)
}
chase.apply(sky,camera,eye)
assert.ok(eye.equals(held) && sky.position.y<height-30)
const restored=reload(sky)
assert.ok(restored.world.contact.grounded && !restored.dark && !restored.fade && restored.gesture==='idle')
assert.deepEqual(restored.position.toArray(),sky.savedPosition)
step(sky,ignored,84)
step(resumed,{},84)
assert.equal(sky.fade,1)
assert.ok(sky.position.equals(resumed.position) && sky.dark && edge.distanceTo(sky.position)<1.25)
assert.ok(sky.position.equals(restored.position) && sky.facing===restored.facing)
assert.equal(sky.yaw,resumed.yaw)
assert.equal(sky.yaw,Math.PI/4)
assert.ok(sky.world.contact.clear('surface',sky.position))
step(sky,ignored,30)
assert.equal(sky.fade,1)
const black=reload(sky)
assert.ok(black.position.equals(sky.position) && !black.dark && !black.fade)
for(let i=0;i<36;i++) step(sky,ignored)
assert.ok(!sky.fade && !sky.dark && sky.breakProgress===undefined)
step(sky)
assert.ok(sky.world.contact.grounded && sky.yaw===Math.PI/4 && sky.pitch===0)
assert.deepEqual(cues,['dream-break'])
step(restored,{forward:1},60)
step(restored,{forward:1,jump:true},181)
assert.ok(restored.breakProgress!==undefined)
for(let i=0;i<110 && restored.fade<1;i++) step(restored)
assert.equal(restored.fade,1)
console.log('Serannian, guarded walk, jump, camera hold, fall and message saves, shorter repeat, return',edge.distanceTo(sky.position),'m')

{
  const {sim,contact,sounds}=course()
  sim.settings.travel.free=true
  step(sim,{rise:1,jump:true},180)
  assert.ok(sim.position.y>40)
  sim.settings.travel.free=false
  step(sim,{},31)
  assert.ok(sim.breakProgress===undefined && sim.dark && sim.fade===1 && contact.grounded && sim.position.y===0)
  step(sim,{},90)
  assert.equal(sounds.length,0)
  contact.terrain.water=()=>({level:.56,depth:.56,current:[0,0]})
  step(sim,{jump:true},5)
  assert.equal(sim.position.y,0)
}

{
  const {sim,contact}=course()
  const chase=new Chase([]), eye=new Vector3(), camera=new PerspectiveCamera()
  function distance(ticks:number) {
    for(let i=0;i<ticks;i++) chase.step(sim,true)
    chase.apply(sim,camera,eye)
    return eye.distanceTo(new Vector3(0,1.45,0))
  }
  assert.ok(Math.abs(distance(1)-4.5)<.001)
  sim.settings.travel.arm=8
  assert.ok(Math.abs(distance(80)-8)<.001)
  const wall=new MeshBVH(new BoxGeometry(4,6,.25).translate(0,1,2))
  contact.solids[0].colliders.push(wall)
  assert.ok(distance(1)<1.65)
  sim.yaw=Math.PI/2
  assert.ok(distance(1)<3 && Math.abs(camera.rotation.y-sim.yaw)<.001)
  assert.ok(distance(80)>7.99)
}
