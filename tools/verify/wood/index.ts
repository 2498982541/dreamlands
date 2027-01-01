import assert from 'node:assert/strict'
import { DoubleSide, Ray, Vector3 } from 'three'
import { EventBus } from '../../../src/core/events.ts'
import type { FrameId, Vec3 } from '../../../src/core/frames.ts'
import { frameToLocal, localToFrame } from '../../../src/core/coordinates.ts'
import { gate as bay, inner, outer } from '../../../src/regions/thran/plan.ts'
import { site as thran } from '../../../src/regions/thran/site.ts'
import { newGame } from '../../../src/core/save.ts'
import { council, garden, moon, onPath, open, origin, path, ring } from '../../../src/regions/enchanted-wood/plan.ts'
import { cavern, flight, gate, offset, seam, stair } from '../../../src/routes/threshold/way.ts'
import { route as koth } from '../../../src/routes/koth/route.ts'
import { Contact } from '../../../src/travel/collision.ts'
import { Controls, dt, Simulation } from '../../../src/travel/simulation.ts'
import { find, residence, solids, terrain } from '../routes/slice.ts'

function start(frame: FrameId,position: Vec3,sprint=false) {
  const {settings}=newGame(frame,{position,forward:[0,0,1],up:[0,1,0]})
  const contact=new Contact(terrain,solids)
  const sim=new Simulation({find,contact,residence,events:new EventBus(),routes:[koth.fit(find,terrain)]},settings,frame,position)
  const c=new Controls(), last=new Vector3(), now=new Vector3()
  const p=sim.position
  // One set of coordinates for the whole way. The change of frame must not show in it.
  const whole=(out: Vector3)=>sim.frame==='threshold' ? out.copy(p).add(offset) : out.copy(p)
  whole(last)
  let metres=0, steepest=0
  function step() {
    c.sprint=sprint
    sim.step(c)
    assert.notEqual(sim.mode,'waking','woke at '+p.toArray())
    const moved=whole(now).distanceTo(last), top=sprint ? 6.5 : 3.2
    assert.ok(moved<top*dt*1.45+.012,'jump of '+moved.toFixed(3)+' m at '+sim.frame+' '+p.toArray())
    steepest=Math.max(steepest,Math.abs(now.y-last.y))
    metres+=moved
    last.copy(now)
  }
  function go(x: number,z: number,name: string) {
    let best=Infinity, stuck=0, frame=sim.frame
    for (;;) {
      if (frame!==sim.frame) {
        const sign=sim.frame==='surface' ? 1 : -1
        x+=sign*offset.x; z+=sign*offset.z
        frame=sim.frame
      }
      const dx=x-p.x, dz=z-p.z, d=Math.hypot(dx,dz)
      if (d<.5) break
      if (d<best-.02) { best=d; stuck=0 }
      assert.ok(stuck++<150,'blocked on '+name+' at '+[p.x-origin[0],p.y,p.z-origin[2]].map(v=>v.toFixed(1))+' '+sim.frame+' '+p.toArray().map(v=>v.toFixed(1)))
      sim.yaw=Math.atan2(-dx,-dz)
      c.forward=1
      step()
    }
    c.forward=0
  }
  // Off the road there is no straight line. Whoever meets a trunk goes round it.
  function reach(x: number,z: number,name: string) {
    let hand=1
    c.forward=1
    for (let k=0;Math.hypot(x-p.x,z-p.z)>.7;) {
      const before=p.clone()
      sim.yaw=Math.atan2(p.x-x,p.z-z)
      step()
      k++
      if (p.distanceTo(before)<.012) {
        sim.yaw+=hand*1.35
        for (let i=0;i<70;i++) step()
        k+=70
        if (k%5===0) hand=-hand
      }
      assert.ok(k<60*60,'no way to '+name+' from '+[p.x-origin[0],p.z-origin[2]])
    }
    c.forward=0
  }
  return {sim,c,p,go,reach,step,get metres() { return metres },get steepest() { return steepest },reset() { metres=0 }}
}

// 1. Start before the gate, go through the slit, down, and out of the hollow oak.
for (const sprint of [false,true]) {
  const w=start('threshold',gate,sprint)
  w.go(0,314,'gate')
  for (let s=2;s<stair.length+1;s+=2) {
    const {p}=stair.along(s)
    if (w.sim.frame==='surface') p.add(offset)
    // Aim ahead in the frame one is in; the walk itself decides where it changes.
    w.go(p.x,p.z,'last stair')
    assert.equal(w.sim.frame,s>seam+1 ? 'surface' : s<seam-1 ? 'threshold' : w.sim.frame)
  }
  console.log(sprint ? 'Run' : 'Walk','from the gate into the wood',w.metres.toFixed(0),'m in',w.sim.time.toFixed(1),'s, largest rise per tick',(w.steepest*1000).toFixed(1),'mm')
  // 2. The road to the plain, the whole of it.
  w.reset()
  for (let s=2;s<open+60;s+=3) { const q=onPath(s); w.go(q.x+origin[0],q.z+origin[2],'road') }
  console.log('road through the wood',w.metres.toFixed(0),'m')
  // 3. And back up to the gate.
  if (sprint) continue
  for (let s=open+57;s>1;s-=3) { const q=onPath(s); w.go(q.x+origin[0],q.z+origin[2],'road back') }
  for (let s=stair.length;s>1;s-=2) { const {p}=stair.along(s); if (w.sim.frame==='surface') p.add(offset); w.go(p.x,p.z,'climb') }
  w.go(gate[0],gate[2],'gate from below')
  assert.equal(w.sim.frame,'threshold')
  w.reset()
  for (let s=flight.length;s>0;s-=2) { const {p}=flight.along(s); w.go(p.x,p.z,'seven hundred steps') }
  for (const [x,z] of [[0,cavern-2],[0,9],[8,3],[7,-5],[0,-8],[0,-cavern-1],[0,-cavern-30],[0,-20],[-14,-14],[-20,0],[-14,14],[0,20],[14,14],[20,0],[14,14],[0,cavern-2]]) w.go(x,z,'cavern')
  for (let s=1;s<flight.length;s+=2) { const {p}=flight.along(s); w.go(p.x,p.z,'down again') }
  w.go(gate[0],gate[2],'gate')
  console.log('gate, cavern, light sleep and back',w.metres.toFixed(0),'m')
}

// 4. Every way into the clearing, the slab, the council and the other road.
const local=(x: number,z: number): Vec3=>[origin[0]+x,terrain.sample('surface',origin[0]+x,origin[2]+z).height,origin[2]+z]
{
  const w=start('surface',local(0,0)), door=[council.x-8.5,council.z-1.3] as const
  for (const [x,z,name] of [[-6,-6,'edge of the circle'],[moon.x+4,moon.z+3,'moon-tree'],[-6,-6,'back'],[0,1,'heart'],[ring.x,ring.z,'circle'],[0,1,'heart'],
    [-.5,4,'slab'],[-.5,15,'slab'],[12,15,'slab'],[-.5,15,'slab'],[-.5,4,'slab'],[0,1,'heart'],[ring.x,ring.z,'circle'],[31,-32,'trail'],[...door,'council door'],[council.x-1.6,council.z-1.2,'council'],[...door,'out again']] as const) w.reach(origin[0]+x,origin[2]+z,name)
  console.log('circle, moon-tree, slab and council',w.metres.toFixed(0),'m')
}
{
  // Thran now stands across the far end of the old road, which goes in by the gate it meets.
  const city=(x: number,z: number)=>frameToLocal(thran,[origin[0]+x,0,origin[2]+z])
  const near=garden.filter(([x,z])=>Math.hypot(x,z)<420), wall=near.findIndex(([x,z])=>Math.hypot(city(x,z)[0],city(x,z)[2])<outer)
  const road=near.slice(0,wall), [u,,v]=city(...road.at(-1)!), a=Math.round(Math.atan2(u,v)/bay)*bay
  const w=start('surface',local(...road[0]),true)
  for (const [x,z] of road) w.go(origin[0]+x,origin[2]+z,'garden road')
  for (const r of [outer+3.4,inner-1.9]) { const [x,,z]=localToFrame(thran,[Math.sin(a)*r,0,Math.cos(a)*r]); w.go(x,z,'gate of Thran') }
  console.log('garden road',w.metres.toFixed(0),'m')
}

// 5. Wandering: nobody is shut in anywhere among the trees.
const wood=solids.find(s=>s.id==='enchanted-wood')!, boles=wood.colliders.filter((_,k)=>wood.manifest.colliders[k].name==='boles')
// From inside a trunk more walls show their backs than their faces, also where two trunks grow through each other.
function inside([x,y,z]: Vec3) {
  return [0,1,2,3].every(k=> {
    const ray=new Ray(new Vector3(x-origin[0],y-origin[1]+1,z-origin[2]),new Vector3(Math.cos(k*1.57),0,Math.sin(k*1.57)))
    const hits=boles.flatMap(b=>b.raycast(ray,DoubleSide))
    return hits.reduce((n,h)=>n+Math.sign(h.face!.normal.dot(ray.direction)),0)>0
  })
}
let free=0, trunks=0, steep=0
for (let i=0;i<240;i++) {
  const a=i*2.39996, r=400*Math.sqrt((i+.5)/240), at=local(Math.cos(a)*r,Math.sin(a)*r)
  if (inside(at)) { trunks++; continue }
  const {sim,c}=start('surface',at,true)
  if (terrain.sample('surface',at[0],at[2]).normal[1]<.8 || (terrain.water('surface',at[0],at[2])?.depth ?? 0)>0) { steep++; continue }
  sim.world.contact.retreat('surface',sim.position,new Vector3(0,0,1))
  c.forward=1
  c.sprint=true
  let far=0
  for (let k=0;k<60*30;k++) {
    if (k%180===0) sim.yaw=a+Math.floor(k/180)*1.9
    sim.step(c)
    far=Math.max(far,Math.hypot(sim.position.x-at[0],sim.position.z-at[2]))
  }
  assert.ok(far>14,'shut in at '+[at[0]-origin[0],at[2]-origin[2]])
  free++
}
console.log(free,'wanderers free,',trunks,'began inside a trunk,',steep,'on banks or in water')
assert.equal(free+trunks+steep,240)
const k=koth.fit(find,terrain), last=k.segments.at(-1)!.exit.position
assert.ok(new Vector3(...last).distanceTo(new Vector3(...find('enchanted-wood')))<.3,'koth ends away from the slab')
console.log('road of',path.length,'points; koth comes up beside the slab')
