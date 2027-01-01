import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { PerspectiveCamera, Vector3 } from 'three'
import { EventBus } from '../../../src/core/events.ts'
import { newGame } from '../../../src/core/save.ts'
import { berth, coast, ground, harbour, highRoad, road, streets, type Point } from '../../../src/regions/moon-city/plan.ts'
import { route as galley } from '../../../src/routes/black-galley/route.ts'
import { route as escape } from '../../../src/routes/cats/route.ts'
import { grids, kinds, read } from '../../../src/terrain/field.ts'
import { Chase } from '../../../src/travel/camera.ts'
import { Contact } from '../../../src/travel/collision.ts'
import { Controls, Simulation } from '../../../src/travel/simulation.ts'
import { readBinary } from '../../bake/binary.ts'
import { cross, embark } from '../routes/run.ts'
import { find, residence, solids, step, terrain } from '../routes/slice.ts'

const routes=[galley,escape].map(r=>r.fit(find,terrain))
const landing=routes[0].segments.at(-1)!
const moon=readBinary('build/assets/world/moon.bin')
// The city's floor behind the quay, the dredged basin before it.
for(const x of [-16,16]) for(const z of [-16,16])
  assert.equal(read(moon,grids.moon,x,z,kinds).height,x<0 ? harbour[1] : -7)
const mooring=new Vector3(...harbour).add(new Vector3(...berth))
assert.ok(new Vector3(...landing.exit.position).distanceTo(mooring)<1e-6)
assert.deepEqual(routes[1].segments[0].entry.position,harbour)
for(let i=0;i<=Math.ceil(10*landing.length);i++) {
  const [x,y,z]=landing.sample(Math.min(.1*i,landing.length)).position
  const floor=terrain.sample('moon',x,z)
  assert.ok(floor.hasGround && y>=floor.height-1e-5,'galley aground at '+[x,y,z])
}
function start([x,z]:Point) {
  const position:[number,number,number]=[x,Math.max(12,ground(x,z)),z]
  const {settings}=newGame('moon',{position,forward:[0,0,-1],up:[0,1,0]})
  return new Simulation({find,contact:new Contact(terrain,solids.slice()),residence,events:new EventBus(),routes},settings,'moon',position)
}

let walked=0
function walk(sim:Simulation,path:Point[],low=11.86) {
  const input=new Controls(),p=sim.position
  for(const [x,z] of path) {
    const length=Math.hypot(x-p.x,z-p.z)
    let t=0
    for(;;) {
      const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
      if(d<.18) break
      assert.ok(++t<60*(3+length/2),'blocked to '+[x,z]+' at '+p.toArray())
      sim.yaw=Math.atan2(-dx,-dz)
      input.forward=+(d>Math.hypot(sim.velocity.x,sim.velocity.z)**2/32+.06)
      input.sprint=d>2
      sim.step(input)
      assert.ok(sim.mode==='walk'||sim.mode==='run',sim.mode+' at '+p.toArray())
      assert.ok(p.y>=low && p.y>=terrain.sample('moon',p.x,p.z).height-.18,'floor '+p.toArray())
    }
    step(sim,{},24)
    walked+=length
  }
}
for(const street of [...streets,road,coast,highRoad]) {
  const sim=start(street[0])
  walk(sim,street)
  walk(sim,street.toReversed())
  console.log(street[0],street.at(-1),'both ways')
}
const sim=start([0,0])
embark(sim,routes[0],false)
console.log('galley',cross(sim,false,()=>{},()=>{}))
// From her deck over the sill to the landing, and by the stair up the face of the quay.
assert.ok(Math.abs(sim.position.y-mooring.y)<.4,'deck '+sim.position.toArray())
walk(sim,[[13,8],[10.2,12],[10.2,39],[6,39],[0,0]],harbour[1]+berth[1]-.3)
assert.ok(Math.abs(sim.position.y-harbour[1])<.2,'not up on the quay '+sim.position.toArray())
walk(sim,[[0,0],[-18,0],[-60,0],...road])
walk(sim,[...coast.toReversed(),[-12,0],[0,0]])
console.log(Math.round(walked),'m walked')
const chase=new Chase([]),camera=new PerspectiveCamera(),eye=new Vector3()
chase.step(sim,false)
step(sim,{depart:true})
assert.equal(sim.journey?.route.id,'cats')
let clearance=Infinity
console.log('leap',cross(sim,false,()=>{
  if(sim.frame!=='moon'||sim.position.y>24) return
  chase.step(sim,false)
  chase.apply(sim,camera,eye)
  clearance=Math.min(clearance,eye.y-terrain.sample('moon',eye.x,eye.z).height)
},()=>{}))
assert.ok(clearance>.31,'camera under quay at '+clearance)
console.log('minimum takeoff camera clearance',clearance)
if(process.argv[2]) {
  const {frames,events,issue,size,peak}=JSON.parse(readFileSync(process.argv[2],'utf8'))
  assert.equal(issue,'')
  assert.deepEqual(size,[2560,1440])
  assert.ok(peak<=2000000)
  const required=new Set(['landing','earth','jetty','leap-70','farm-11',...streets.map((_,i)=>'street-'+i)])
  const times:number[]=[]
  for(const {name,triangles,calls,median,samples,eye} of frames) {
    assert.equal(samples,4,name)
    if(name.startsWith('sea-')) assert.ok(eye[1]>0,name)
    if(name.startsWith('leap-')) assert.ok(eye[1]>12,name)
    assert.ok(triangles<=2500000 && calls<=800 && median>0 && median<=12,name)
    required.delete(name)
    times.push(median)
  }
  assert.equal(required.size,0,[...required].join(', '))
  assert.ok(times.filter(t=>t<=9).length>times.length/2)
  assert.ok(events.includes('ivory-flute'))
  assert.deepEqual(events.filter((e:string)=>e!=='ivory-flute'&&e!=='leave'&&e!=='enter'),['silence','ears','chorus','ranks','earthrise'])
  console.log(frames.length,'GPU captures checked')
}
