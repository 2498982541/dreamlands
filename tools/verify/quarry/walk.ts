import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { stones } from '../../../src/regions/giant-quarry/brink.ts'
import { site as path } from '../../../src/regions/onyx-path/site.ts'
import { axis, end, gate, height, join, lip, origin, point } from '../../../src/regions/onyx-path/track.ts'
import { Controls } from '../../../src/travel/simulation.ts'
import { find,reload,step,start as create } from '../routes/slice.ts'

function start(z:number,offset=0) {
  const sim=create(localToFrame(path,point(z,offset,.13)))
  const names:string[]=[], input=new Controls()
  sim.world.events.on('event',e=>names.push(e.name))
  const tick=()=>sim.step(input)
  for(let i=0;i<25;i++) tick()
  return {sim,p:sim.position,names,brink:sim.brink,ride:sim.ride,input,tick}
}

function journey(mount:boolean) {
  const {sim,p,names,ride,input,tick}=start(gate)
  if(mount) {
    input.act=true
    for(let i=0;i<60;i++)tick()
    assert.equal(sim.vehicle,ride.animal,'Mount at Urg')
  }
  const old=new Vector3()
  for(const goal of [end+2,gate]) {
    const sign=goal>0?1:-1
    let metres=0,steps=0
    while(sign*(goal-(p.z-origin[2]))>.38) {
      const z=p.z-origin[2],x=p.x-origin[0]
      assert.ok(++steps<72000 && sim.frame==='surface' && Math.abs(p.y-origin[1]-height(z))<2,
        'Lost footing '+JSON.stringify({x,z,y:p.y,steps,goal}))
      const k=Math.hypot(1,(axis(z+.5)-axis(z-.5)))
      const lead=sign*(sim.vehicle?3:.92)/k
      const dx=axis(z+lead)-x
      const speed=(sim.vehicle?8:3.2)/Math.hypot(dx,lead)
      const cap=sim.vehicle?14:3.2
      input.right=dx*speed/cap
      input.forward=-lead*speed/cap
      if (mount && sign<0 && z<0 && z>-.3) input.act=true
      old.copy(p)
      tick()
      metres+=p.distanceTo(old)
      if (mount && z<0) {
        assert.equal(sim.vehicle,undefined,'Reboarded the bolting yak')
        assert.ok(ride.fleeing || ride.phase==='gone','Yak did not flee')
      }
    }
    console.log(mount?'ride':'walk',sign<0?'north':'south',Math.round(metres),'m',steps,'ticks')
    if(mount && sign<0) {
      assert.deepEqual(names.filter(n=>!['dislodged','enter','leave','return'].includes(n)),['mounted','leading','balk','cry','bolt','gone'])
      assert.equal(sim.vehicle,undefined)
    }
  }
  if(mount) assert.ok(ride.animal.position.distanceTo(p)<5,'Yak did not return at Urg')
}

export function verifyWalk() {
  assert.equal(find('giant-quarry')[0],352)
  let metres=0
  for(let z=gate;z>0;z--) metres+=Math.hypot(1,axis(z)-axis(z-1),height(z)-height(z-1))
  assert.ok(Math.abs(1400-metres)<50)
  console.log('Approach',metres.toFixed(1),'m')
  journey(false)
  journey(true)
  const {sim,ride}=start(gate)
  step(sim,{act:true},60)
  sim.position.set(...localToFrame(path,point(71,0,ride.animal.seat)))
  step(sim,{},75)
  assert.equal(ride.phase,'balk')
  let continued=reload(sim)
  step(continued,{act:true},48)
  assert.equal(continued.ride.phase,'led')
  assert.equal(continued.vehicle,undefined)
  continued=reload(continued)
  step(continued)
  assert.equal(continued.ride.phase,'led')
  continued.settings.travel.free=true
  step(continued)
  continued.settings.travel.free=false
  step(continued)
  continued=reload(continued)
  step(continued)
  assert.equal(continued.ride.phase,'idle','released lead reconnected')
  for(let z=end+1;z<join;z++) {
    const {sim,p,input,tick}=start(z,lip(z)-axis(z)+.53)
    input.right=-1
    const rim=p.clone()
    let drop=0
    for(let t=0;t<438 && sim.fade<1;t++) {
      tick()
      drop=Math.max(drop,rim.y-p.y)
    }
    assert.ok(sim.breakProgress===1 && sim.dark && sim.fade===1 && drop>40,'Missed fall at '+z+' '+drop)
    assert.ok(sim.frame==='surface' && rim.distanceTo(p)<2 && sim.world.contact.clear(sim.frame,p),'Return '+z+' '+p.toArray())
  }
  for(const [i,stone] of stones.entries()) {
    const {sim,brink,names}=start(stone.z,stone.x-axis(stone.z))
    assert.ok(brink.time[i]>0,'Unmoved stone at '+stone.z)
    assert.deepEqual(names,['dislodged'])
    const restored=reload(sim)
    step(restored)
    assert.ok(restored.brink.time[i]>brink.time[i],'stone restarted')
  }
  console.log(join-end-1,'falls back to the rim and',stones.length,'loose stones')
}
