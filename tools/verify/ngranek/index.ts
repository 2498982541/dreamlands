import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { DreamClock } from '../../../src/core/clock.ts'
import { frameToLocal, localToFrame } from '../../../src/core/coordinates.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { face, length, level, trail, way } from '../../../src/regions/ngranek/plan.ts'
import { site } from '../../../src/regions/ngranek/site.ts'
import { route } from '../../../src/routes/night-gaunts/route.ts'
import { Controls } from '../../../src/travel/simulation.ts'
import { find, start, step, terrain } from '../routes/slice.ts'

const world=(p: Vec3) => localToFrame(site,p)
const local=(p: Vector3) => frameToLocal(site,p.toArray())

// The way up and down with the player's own simulation, at a walk and at a run.
function climb(from: number,to: number,sprint: boolean) {
  const sign=Math.sign(to-from), [x,y,z]=way(from)
  const sim=start(world([x,y+.4,z])), input=new Controls()
  step(sim,{},40)
  let ticks=0, off=0, where=''
  for (let m=from+sign*4; sign*(to-m)>0; m+=sign*4) {
    const goal=way(m)
    let best=Infinity, stuck=0
    for (;;) {
      const [a,,b]=local(sim.position), dx=goal[0]-a, dz=goal[2]-b, d=Math.hypot(dx,dz)
      if (d<.7) break
      if (d<best-.02) { best=d; stuck=0 }
      assert.ok(++stuck<120,'blocked at '+local(sim.position).map(v => v.toFixed(1))+' on metre '+m)
      input.right=dx/d
      input.forward=-dz/d
      input.sprint=sprint
      sim.step(input)
      ticks++
      const [u,h,v]=local(sim.position), near=trail(u,v)
      if (Math.abs(h-near.height)>off) {
        off=Math.abs(h-near.height)
        where=[u,h,v].map(q => q.toFixed(1))+' on metre '+near.at.toFixed(0)
      }
      assert.equal(sim.mode==='waking',false,'fell at '+[u,h,v].map(q => q.toFixed(1)))
    }
  }
  assert.ok(off<1.2,'left the way by '+off+' at '+where)
  console.log(sign<0 ? 'down' : 'up',sprint ? 'running' : 'walking',(ticks/3600).toFixed(2),'min, at most',off.toFixed(2),'m from the drawn height')
  return ticks/3600
}
// A traveller runs some of it. Six minutes lie between the two.
const slow=climb(2,length-1,false), fast=climb(2,length-1,true)
assert.ok(slow<9 && fast>3 && Math.abs((slow+fast)/2-6)<1,'the climb takes '+[slow,fast])
climb(length-1,3,false)

// The likeness stays behind the spur until its corner, then nothing stands before it.
const {contact}=start(world([0,.3,0])).world
const u=(right: number,up: number,forward: number): Vec3 =>
  [face.x+right*face.fz+forward*face.fx,face.chin+up,face.z-right*face.fx+forward*face.fz]
// Four metres before the stone at each feature of sculpt/head.py, in the elevation.
const marks={brow:u(14.6,198,63),'left eye':u(55.4,172.3,39.6),'right eye':u(-31.5,172.3,53.4),nose:u(14.7,96.7,63.7),
  mouth:u(11.4,55.5,42.7),chin:u(9.5,2.7,31),'ear lobe':u(91.9,39.6,-49.5)}
function seen(eye: Vec3) {
  const a=new Vector3(...world(eye))
  return Object.entries(marks).filter(([,p]) => !contact.occluded('surface',a,new Vector3(...world(p)))).map(([name]) => name)
}
let hidden=0
for (let m=0; m<length-14; m+=6) {
  const [x,y,z]=way(m)
  if (seen([x,y+1.73,z]).length) hidden=Math.max(hidden,m)
}
console.log(hidden ? 'first glimpse '+(length-hidden).toFixed(0)+' m before the end of the way' : 'hidden until the last corner')
assert.ok(!hidden || length-hidden<45,'seen too early at metre '+hidden)
const stand: Vec3=[-10,1.73,-2]
const open=seen(stand)
console.log('from the last ledge:',open.join(', '))
assert.equal(open.length,Object.keys(marks).length)
// Large enough to fill the picture, and looking past the one who came.
const away=new Vector3(...u(0,190,30)).sub(new Vector3(...stand))
const lower=Math.atan2(face.chin-stand[1],Math.hypot(away.x,away.z)), upper=Math.atan2(face.crown-stand[1],Math.hypot(away.x,away.z))
console.log('height in the eye',((upper-lower)*180/Math.PI).toFixed(1),'degrees at',away.length().toFixed(0),'m')
assert.ok(upper-lower>.56)

// Sun on the brow: from which hour is the way from the face to the sun free.
const lit: number[]=[]
for (let h=6; h<18.2; h+=.1) {
  const a=Math.PI*(h-6)/12, sun=new Vector3(Math.cos(a),Math.sin(a),.45).normalize()
  const facing=sun.x*face.fx+sun.z*face.fz
  if (sun.y<-.02 || facing<.35) continue
  const p=new Vector3(...world(u(-20,150,60)))
  if (!contact.occluded('surface',p,p.clone().addScaledVector(sun,900))) lit.push(h)
}
console.log('sun before the face from',lit[0]?.toFixed(1),'to',lit.at(-1)?.toFixed(1))
assert.ok(lit[0]<17 && lit.at(-1)!>17.8)

// The ledge itself: firm, level with the chart, and one can turn on it.
const sim=start(world([0,.4,0]))
step(sim,{},60)
assert.ok(sim.world.contact.grounded && Math.abs(sim.position.y-level)<.35,'ledge at '+sim.position.y)
for (const [x,z] of [[-10,-2],[-6,5],[-3,-5],[0,0]]) for (let i=0; i<400; i++) {
  const [a,,b]=local(sim.position), d=Math.hypot(x-a,z-b)
  if (d<.3) break
  step(sim,{right:(x-a)/d,forward:-(z-b)/d})
  assert.ok(i<399,'no way across the ledge to '+[x,z])
}

// Taken from the ledge after dark and set down among the bones.
const carried=route.fit(find,terrain)
const taken=start(world([0,.3,0]))
taken.world.routes=[carried]
const night=new DreamClock(19.2)
step(taken,{},60)
step(taken,{act:true})
assert.ok(taken.journey,'nobody comes')
let ticks=0
while (taken.journey && ticks<60*400) { step(taken); ticks++ }
const pnath=new Vector3(...find('pnath'))
console.log('night-gaunts: hour',night.hour,'carried',(ticks/60).toFixed(0),'s to',taken.frame,taken.position.distanceTo(pnath).toFixed(1),'m from Pnath')
assert.ok(taken.frame==='underworld' && taken.mode==='walk' && taken.position.distanceTo(pnath)<12)
// The pull goes into the cave, never through its wall.
for (let s=1; s<17; s+=.5) {
  const p=new Vector3(...carried.segments[0].sample(s).position)
  assert.ok(!contact.occluded('surface',p,p.clone().addScaledVector(new Vector3(...carried.segments[0].sample(s).forward),.45)),'rock in the way at '+s)
}
