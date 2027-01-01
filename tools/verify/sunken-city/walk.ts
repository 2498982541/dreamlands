import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { columns, origin, tau } from '../../../src/regions/sunken-city/plan.ts'
import { outskirts } from '../../../src/regions/sunken-city/ruins.ts'
import { Controls } from '../../../src/travel/simulation.ts'
import { reload, start, step, terrain } from '../routes/slice.ts'

type Point=readonly [number,number]
const [x,y,z]=origin
const landing:Point=[0,-48], shrine:Point=[-24,-48]
const vessel=[x,2,z] as const

export function walk() {
  let sim=start(vessel)
  step(sim,{act:true},55)
  const boat=sim.vehicle!.id
  const before=new Vector3(),c=new Controls()
  function dive() {
    step(sim,{act:true})
    assert.equal(sim.journey?.route.id,'sunken-city')
    let n=0
    while(sim.journey) {
      before.copy(sim.position)
      sim.step(c)
      assert.ok(sim.position.distanceTo(before)<.11,'cut during dive')
      assert.ok(++n<1200,'dive too long')
    }
    step(sim,{},18)
    return n
  }
  const down=dive()
  assert.equal(sim.snapshot().diving,boat)
  assert.equal(sim.mode,'walk')
  assert.equal(sim.position.y,y)
  let metres=0,legs=0
  function go(...points:Point[]) {
    const p=sim.position
    for(const [u,v] of points) {
      legs++
      let best=Infinity,idle=0
      while(true) {
        const dx=x+u-p.x,dz=z+v-p.z,d=Math.hypot(dx,dz)
        if(d<.08) break
        if(d<best-.03) { best=d; idle=0 }
        if(++idle>70) throw Error('blocked at '+[p.x-x,p.y-y,p.z-z]+' going to '+[u,v])
        sim.yaw=Math.atan2(-dx,-dz)
        c.forward=d<.45?d*2:1
        c.sprint=d>2.4
        before.copy(p)
        sim.step(c)
        assert.ok(!sim.fade && p.y>=terrain.sample('surface',p.x,p.z).height-.04 && p.y>=before.y-.47 && sim.mode!=='waking','fell '+[u,v])
        metres+=p.distanceTo(before)
      }
      c.sprint=false
      c.forward=0
      step(sim,{},26)
      assert.ok(sim.world.contact.grounded,'no ground at '+[u,v])
    }
  }
  go(shrine)
  for(let i=0;i<columns;i++) {
    const a=i*tau/columns
    go([-24+19.2*Math.sin(a),-48+19.2*Math.cos(a)],shrine)
    assert.ok(Math.abs(sim.position.y-y-2.375)<.03)
  }
  go([-24,29],[-20,31],[-20,38],[-24,39],[-24,86],[-24,39],[-28,37],[-28,30],[-24,29],shrine,
    landing,[0,34],[0,-48],[0,0],[76,0],[0,0],[0,34],[69,34],[46,34],[46,-72],[46,90],
    [46,74],[-75,74],[69,74],[46,74],[46,34],[-19,34],[-21,38],[-28,38],[-29,34],
    [-75,34],[-56,34],[-56,-72],[-56,90],[-56,34],[-29,34],[-28,30],[-20,30],[-19,34],
    [13,34],[13,-72],[13,89])
  go([13,56],[4,75],[4,92],[13,104])
  sim=reload(sim)
  go([13,116],[4,116],[4,136],[22,136],[22,116],[13,116],[13,98],
    [-10,98],[-10,150],[36,150],[36,98],[13,98],[13,34],[0,34],landing)
  const returned=sim
  const ruins=outskirts().homes.flat()
  for(const home of ruins) {
    const room=new Vector3().setFromMatrixPosition(home)
    const door=new Vector3(0,0,6.22).applyMatrix4(home)
    const floor=terrain.sample('surface',door.x+x,door.z+z).height
    sim=start([door.x+x,floor,door.z+z])
    sim.restore(returned.snapshot())
    go([room.x,room.z],[door.x,door.z])
  }
  sim=returned
  const up=dive()
  assert.equal(sim.mode,'aboard')
  assert.equal(sim.vehicle!.id,boat)
  console.log(ruins.length,'houses,',legs,'legs,',Math.round(metres),'m, dive and return ticks',down,up)
}
