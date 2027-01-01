import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import type { Vec3 } from '../../../src/core/frames.ts'
import { frameToLocal, localToFrame } from '../../../src/core/coordinates.ts'
import { docks } from '../../../src/terrain/decks.ts'
import { bridge, fork, incline, pier, port, street } from '../../../src/regions/ilek-vad/plan.ts'
import { gangway } from '../../../src/vehicles/galley.ts'
import { start, step, terrain } from '../routes/slice.ts'

const quay=(z:number):Vec3=>[0,incline(z)+.16,z]
const top=(x:number,z:number):Vec3=>[x,street(z)+.04,z]
const spur=(x:number):Vec3=>[x,bridge(x),25]
const sea=(x:number,z:number):Vec3=>[x-400,4.4,z+100]
const roads:Record<string,Vec3[]>={
  harbour:[[0,1.15,4.2],quay(25),quay(178),quay(244),top(0,350),top(0,388),top(0,516),[0,225,580]],
  steps:[quay(fork),[-10,incline(fork)+.12,fork],[-51,pier,fork],spur(-130),spur(-235),sea(120,-75),sea(42,-75)],
  gallery:[sea(42,-75),sea(42,32),sea(-116,32),sea(-116,78),sea(-185,78),sea(-185,-75),sea(42,-75)],
  throne:[top(0,348),top(-13,348),top(-13,256),top(-95,256),[-95,223.79,225.5]],
  'opal terrace':[top(-104,259),top(-106,236),top(-106,209),top(-83,209),top(-83,256)],
  'gate street':[top(-147,492),top(147,492)],
  'high road':[top(-156,408),top(156,408)],
  'brow road':[top(-251,348),top(251,348)],
}
for(const s of [-1,1]) {
  const hall=(x:number,z:number):Vec3=>[x*s,incline(244),z]
  roads['halls '+s]=[quay(244),hall(34,244),hall(184,244),hall(184,267),hall(24,267),hall(24,244)]
  roads['rim '+s]=[top(s*14,343),top(s*14,253),top(s*131,253),top(s*146,269),top(s*146,283),top(s*225,283)]
  roads['inner '+s]=[top(s*81,256),top(s*81,395),top(s*68,420),top(s*68,502)]
  roads['outer '+s]=[top(s*171,282),top(s*171,405),top(s*135,423),top(s*135,506)]
  roads['entrances '+s]=[top(s*15,287),top(s*232,287)]
  roads['quay walk '+s]=[top(s*15,385),top(s*151,385)]
  for(const x of [45,126,207]) for(let i=-2;i<=2;i++) {
    const a=s*x+8.35*i, z=x===45?294:x===126?297:301
    roads['loggia '+a]=[top(a,z-3),top(a,z+4)]
  }
  for(let i=-2;i<=2;i++) {
    const x=99*s+9*i
    roads['high arches '+x]=[top(x,385),top(x,398)]
  }
  for(let i=0;i<(s<0?6:7);i++) {
    const x=s<0?-82+(i-2.5)*8.7:93+(i-3)*8.5
    roads['low arches '+x]=[top(x,271),top(x,285)]
  }
}

export function walk() {
  const portSide=docks.get('ilek-vad')!
  const ship=start(portSide.home.shore)
  const {contact}=ship.world
  for(const kind of ['galley','black'] as const) {
    const {hull}=gangway(kind)
    const {socket,channel,yaw}=portSide.home
    const p=new Vector3(...socket)
    for(const at of [...channel,...channel.slice(0,-1).reverse(),socket]) {
      contact.sail(p,new Vector3(...at).sub(p).setY(0),1,yaw,yaw,hull)
      assert.ok(Math.hypot(p.x-at[0],p.z-at[2])<.001,kind+' channel blocked at '+p.toArray())
    }
    for(const at of [socket,portSide.anchorage]) {
      const v=new Vector3(-portSide.dx,0,-portSide.dz)
      contact.sail(new Vector3(...at),v,1/60,yaw,yaw,hull)
      assert.ok(v.lengthSq()>0,kind+' berth blocked at '+at)
    }
  }
  step(ship,{},15)
  step(ship,{act:true},65)
  assert.equal(ship.mode,'aboard')
  step(ship,{act:true},65)
  assert.equal(ship.mode,'walk')
  ship.dispose()
  const uphill=start(portSide.home.shore)
  const {position:p}=uphill
  for(let i=0;Math.hypot(p.x-portSide.x,p.z-portSide.z)<388;i++) {
    step(uphill,{right:portSide.dx,forward:-portSide.dz,sprint:true})
    assert.ok(i<4000 && uphill.world.contact.grounded && uphill.mode==='run','quay at '+frameToLocal(port,p.toArray()))
  }
  assert.ok(Math.abs(terrain.sample('surface',p.x,p.z).height-p.y)<.025)
  uphill.dispose()
  let metres=0,passes=0
  for(const [name,road] of Object.entries(roads)) for(const path of [road,road.toReversed()]) {
    const sim=start(localToFrame(port,path[0]))
    const p=sim.position
    const where=()=>frameToLocal(port,p.toArray()).map(n=>+n.toFixed(2))
    step(sim,{},22)
    for(const goal of path.slice(1)) {
      const [x,y,z]=localToFrame(port,goal)
      let best=Infinity,wait=0
      for(;;) {
        const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
        const v=Math.hypot(sim.velocity.x,sim.velocity.z)
        if(d<.18 && v<1.96) break
        if(d<best-.022) { best=d;wait=0 }
        assert.ok(wait++<96,name+' blocked at '+where()+' toward '+goal)
        sim.yaw=Math.atan2(-dx,-dz)
        const old=p.clone()
        step(sim,{forward:d>v*v/32+.04?Math.min(1,d):0,sprint:d>2})
        assert.ok(p.distanceTo(old)<.61 && sim.mode!=='waking' && p.y>0,name+' fell at '+where())
        metres+=old.distanceTo(p)
      }
      step(sim,{},32)
      assert.ok(Math.abs(p.y-y)<.45 && sim.world.contact.grounded,name+' at '+where()+' expected '+goal)
    }
    passes++
    sim.dispose()
  }
  console.log(passes,'walks,',Math.round(metres),'metres')
}
