import assert from 'node:assert/strict'
import { BoxGeometry,Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { EventBus } from '../../../src/core/events.ts'
import { newGame } from '../../../src/core/save.ts'
import { mappedPlace } from '../../../src/routes/places.ts'
import { route as dive } from '../../../src/routes/sunken-city/route.ts'
import type { Terrain } from '../../../src/terrain/index.ts'
import { Contact, type Solid } from '../../../src/travel/collision.ts'
import { Controls, Simulation } from '../../../src/travel/simulation.ts'
import { hills } from '../../../src/travel/testing/hills.ts'
import { gangway } from '../../../src/vehicles/galley.ts'
import { sea } from '../../../src/travel/testing/sea.ts'
import { embark } from '../routes/run.ts'

export function hazards() {
  const c = new Controls()
  const make = (terrain: Terrain,solids: Solid[]=[]) => {
    const state = newGame('surface',{ position:[0,0,0],forward:[0,0,-1],up:[0,1,0] })
    const find = (id: string) => id==='sunken-city' ?
      new Vector3(...mappedPlace(id)).setY(-36).toArray() : mappedPlace(id)
    return new Simulation({ contact:new Contact(terrain,solids),routes:[dive.fit(find,terrain)],find,
      events:new EventBus(),residence:{ pin:() => () => {},collisionReady:() => true },
    },state.settings,'surface',state.pose.position)
  }
  function run(sim: Simulation,n: number) {
    for (let i=0; i<n; i++) sim.step(c)
  }
  const drop = make(hills)
  drop.position.set(15999.99,500,0)
  c.right = 1
  run(drop,90)
  assert.ok(!drop.fade && drop.position.y<475 && drop.velocity.y<-36,'cliff cancelled gravity')
  // The fall is seen; the way down that is not is taken only behind the black.
  for (let i=0; i<630; i++) {
    const y=drop.position.y
    drop.step(c)
    if (y-drop.position.y>2) assert.equal(drop.fade,1,'rescue in sight')
  }
  assert.equal(drop.frame,'surface')
  assert.equal(drop.position.y,0)
  c.right = 0
  const [x,,z] = mappedPlace('ulthar')
  for (const rise of [1000,-1000,0]) {
    // Either side of the horse will do for getting down, so both are barred.
    const walls = [-.74,.74].map(d => new MeshBVH(new BoxGeometry(.02,3,6).translate(d,1,0)))
    const sim = make({ reef:()=>false,depth:() => -Infinity, water:() => null, sample:(_,a) => ({ height:Math.abs(a-x-4)>1 ? rise : 0,ground:'rock',wetness:0,excluded:false,normal:[0,1,0],nightfall:0,hasGround:true }) },
      rise ? [] : [{ origin:[x+4,0,z],frame:'surface',yaw:0,radius:10,colliders:walls }])
    // The horse waits where this flat ground, its cliff and its wall expect it, wherever its station is.
    sim.vehicles[0].position.set(x+4,0,z)
    sim.vehicles[0].yaw=0
    sim.position.copy(sim.vehicles[0].position)
    c.act = true
    run(sim,60)
    c.act = true
    run(sim,60)
    assert.equal(sim.mode,'mounted','unsafe dismount '+rise)
    assert.equal(sim.position.x,x+4)
  }
  // Independent LOD0 extents in the rig's gangway frame, in metres.
  for (const [kind,bow,stern] of [['galley',25.078,17.673],['black',25.386,22.433]] as const) {
    const {hull}=gangway(kind)
    const wall=new MeshBVH(new BoxGeometry(80,4,.08))
    for (const sign of [-1,1]) {
      const reef:Solid={origin:[5000,0,6200+sign*36],frame:'surface',yaw:0,radius:41,colliders:[wall]}
      const contact=new Contact(sea,[reef])
      const p=new Vector3(5000,0,6200),v=new Vector3(0,0,sign*22)
      contact.sail(p,v,2,0,0,hull)
      const gap=35.96-(p.z-6200)*sign-(sign<0 ? bow : stern)
      assert.ok(!v.lengthSq() && gap>=-.001 && gap<.401,kind+' hull missed reef '+gap)
      contact.solids.pop()
      p.z=6200
      v.z=sign*22
      contact.sail(p,v,2,0,0,hull)
      assert.ok((p.z-6200)*sign>36,kind+' stopped without reef')
    }
    const turn=new Contact(sea,[{origin:[5000,0,6180],frame:'surface',yaw:0,radius:41,colliders:[wall]}])
    const angle=turn.sail(new Vector3(5000,0,6200),new Vector3(),1,Math.PI/2,-Math.PI/2,hull)
    assert.ok(angle>0 && angle<Math.PI/2,kind+' turned through reef')
  }
  const sim = make(hills)
  const r = sim.world.routes[0]
  embark(sim,r,false)
  run(sim,2400)
  assert.equal(sim.position.y,-63,'landing must use the offset sea floor')
  assert.equal(sim.mode,'walk')
  assert.equal(sim.frame,'surface')
  console.log('Cliff, transfer sweeps, hull, submerged anchor and sea floor passed')
}
