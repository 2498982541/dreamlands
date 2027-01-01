import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { Contact } from '../../../src/travel/collision.ts'
import { gangway } from '../../../src/vehicles/galley.ts'
import { frameToLocal, localToFrame } from '../../../src/core/coordinates.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import type { SiteDef } from '../../../src/core/site.ts'
import { site } from '../../../src/regions/inganok/site.ts'
import { site as urg } from '../../../src/regions/urg/site.ts'
import { site as selarn } from '../../../src/regions/selarn/site.ts'
import { site as path } from '../../../src/regions/onyx-path/site.ts'
import { gate, point } from '../../../src/regions/onyx-path/track.ts'
import { hill, quay, shrine, crown } from '../../../src/regions/inganok/plan.ts'
import { cx, files, floor, lodge } from '../../../src/regions/inganok/ritual.ts'
import { docks } from '../../../src/terrain/decks.ts'
import { start, step, find, terrain, solids } from '../routes/slice.ts'

const {manifest}=solids.find(s=>s.id===site.id)!
const count=(name:string)=>manifest.meshes.find(p=>p.name===name)!.cells!.reduce((n,c)=>n+c.count,0)
assert.equal(count('lodge-inlaidOnyx'),7)
assert.equal(count('seven-doors'),7)
assert.equal(count('nine-panels')+count('seven-doors'),16)
assert.equal(count('masked-priest'),63)
assert.equal(count('stiff-gait'),126)
assert.ok(manifest.silhouette.chunks.reduce((n,c)=>n+c.triangles,0)<=1500)
const houses=manifest.meshes.filter(p=>p.name.startsWith('street-house-'))
assert.equal(houses.length,10)
console.log('houses',houses.reduce((sum,p)=>sum+count(p.name),count('onyx-lower')))
const dock=docks.get('inganok')!
for(const {socket,channel} of [dock.home,{socket:dock.anchorage,channel:[]}]) for(const kind of ['galley','black'] as const) {
  const contact=new Contact(terrain,solids)
  const {hull}=gangway(kind)
  const position=new Vector3(...socket),velocity=new Vector3(-dock.dx,0,-dock.dz)
  position.y=terrain.water('surface',position.x,position.z)!.level
  contact.sail(position,velocity,1/60,dock.yaw,dock.yaw,hull)
  assert.ok(velocity.lengthSq()>0)
  for(const p of [...channel,...channel.slice(0,-1).reverse(),socket]) {
    velocity.set(...p).sub(position).y=0
    contact.sail(position,velocity,1,dock.yaw,dock.yaw,hull)
    assert.ok(Math.hypot(p[0]-position.x,p[2]-position.z)<.001,kind+' channel blocked')
  }
}
let ticks=0
function tour(place:SiteDef,from:Vec3) {
  const sim=start(localToFrame(place,from))
  const where=()=>frameToLocal(place,sim.position.toArray()).map(v=>v.toFixed(2))
  function go(p:Vec3) {
    const [x,,z]=localToFrame(place,p)
    let stalled=0,last=Infinity,budget=0
    for(;;) {
      const dx=x-sim.position.x,dz=z-sim.position.z,d=Math.hypot(dx,dz)
      if(d<(sim.vehicle?.62:.32)) break
      stalled=d>=last-.001?stalled+1:0
      assert.ok(++budget<6000&&stalled<95,place.id+' stuck at '+where()+' to '+p)
      last=d
      const y=sim.position.y
      sim.yaw=Math.atan2(-dx,-dz)
      step(sim,{forward:Math.min(1,Math.sqrt(23*d)/(sim.vehicle?14:7.8)),sprint:true})
      ticks++
      assert.ok(sim.mode==='walk'||sim.mode==='run'||sim.mode==='mounted',sim.mode+' at '+where())
      assert.ok(sim.position.y>y-.49,'fall at '+where())
    }
    step(sim,{},24)
  }
  return {go,sim,where}
}
function walk(place:SiteDef,from:Vec3,...rest:Vec3[]) {
  const {go}=tour(place,from)
  for(const p of rest) go(p)
}
const berth=frameToLocal(site,docks.get('inganok')!.home.shore)
const {sim,go}=tour(site,berth)
go([0,quay,135])
const mount=sim.vehicles.find(v=>v.kind==='yak'&&v.home==='inganok')!
go(frameToLocal(site,mount.position.toArray()))
step(sim,{act:true},55)
assert.equal(sim.mode,'mounted')
go([0,0,0])
go(frameToLocal(site,find('urg')))
console.log('yak to Urg',ticks)
walk(site,berth,[0,quay,131],[0,hill(72),72],[0,0,13],[20,0,2],[20,0,-38],[0,0,-39],[0,shrine,-76],
  [0,0,-39],[16,0,-37],[16,0,0],[0,0,0],[0,quay,131],berth)
for(const i of files) walk(site,[cx,0,-5],[cx,floor,-23],lodge(i,10.72),[cx,floor,-23],[cx,0,-5])
console.log('walks',ticks)
for(const s of [-1,1]) {
  const inn=s*16
  walk(site,[0,quay,153],[s*86,quay,153],[inn,quay,153],[inn,quay,136],[inn,quay,153])
  walk(site,[s*6.56,hill(124)+.18,124],[s*6.56,crown,71],[s*6.56,0,32])
  for(const x of [26,48,70.5,95.5,120])
    walk(site,[s*x,quay,126],[s*x,crown,69],[s*x,0,33])
  walk(site,[s*36,0,33],[s*36,0,-24])
  walk(site,[s*17,0,-37],[s*17,shrine,-74],[s*28,shrine,-78])
}
console.log('quays and terraces',ticks)
for(const x of [-26,-112.94]) walk(site,[x,hill(-67),-67],[x,11.638,-32],[-70,11.638,-32])
for(const s of [-1,1]) {
  walk(site,[95,0,36],[95,shrine,-4],[95,shrine,-39],[95+s*21,shrine,-39],
    [95+s*21,shrine,-3],[95,shrine,-3],[95,0,36])
}
walk(site,[91,shrine,-103],[71,shrine,-103],[88,shrine,-103])
walk(site,[28.2,hill(-67),-67],[28.2,11.638,-32],[65.73,11.638,-32],[65.73,0,-2])
console.log('viaducts, garden and miners',ticks)
for(const town of [urg,selarn]) {
  const z=town===urg?32:0,x=town===urg?-4.5:0
  walk(town,[64,0,z],[-65,0,z],[-19,0,z],[-19,0,z+17],[-19,0,z])
  walk(town,[x,0,z+26],[x,0,z-26])
  for(const x of [-44,-27,27,44]) walk(town,[x,0,z+25],[x,0,z+1])
}
console.log('towns',ticks)
const trail=tour(path,point(gate))
for(let z=gate-7;z>0;z-=7) trail.go(point(z))
trail.go(point(0))
console.log('ledge',ticks)
