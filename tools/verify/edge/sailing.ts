import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { turnBack } from '../../../src/regions/basalt-pillars/current.ts'
import { origin } from '../../../src/regions/basalt-pillars/range.ts'
import { brink } from '../../../src/terrain/field.ts'
import { cascade } from '../../../src/terrain/water.ts'
import { gangway } from '../../../src/vehicles/galley.ts'
import { cross, embark } from '../routes/run.ts'
import { find, start, step } from '../routes/slice.ts'
import { verifyLocation } from '../places/landmarks.ts'

verifyLocation('basalt-pillars','surface',find('basalt-pillars'))
verifyLocation('outer-void','void',find('outer-void'))

const sim=start(find('dylath-leen'))
const route=sim.world.routes.find(p=>p.id==='black-galley')!
const cues:string[]=[]
sim.world.events.on('sound',e=>cues.push(e.name))
embark(sim,route,false)
const ship=sim.vehicle!, keel=ship.position.clone(), delta=new Vector3()
const hull=gangway(ship.kind).hull
const j=sim.journey!
let yaw=ship.yaw, pitch=0, freeboard=Infinity, cleared=0, approach=Infinity, aether=Infinity
const report=cross(sim,false,()=>{
  const d=j.distance-route.segments[1].start
  if(j.index===0 && d> -4000) {
    const pos=ship.position
    approach=Math.min(approach,Math.hypot(pos.x-origin[0],pos.z-origin[2]))
    if(d< -40 && ++cleared>1) {
      delta.subVectors(pos,keel).y=0
      sim.world.contact.sail(keel,delta,1,yaw,ship.yaw,hull)
      assert.ok(Math.hypot(keel.x-pos.x,keel.z-pos.z)<.001,'hull aground '+d)
    }
    keel.copy(pos)
    yaw=ship.yaw
  }
  if(j.index===1) {
    const slope=sim.shipPitch
    pitch=Math.min(pitch,slope)
    for(const [aft,rail] of [[0,1.55],[10,1.6],[17,2.04],[20,2.76]]) {
      const run=brink(ship.position.z)-ship.position.x-aft*Math.cos(slope)
      const y=ship.position.y+rail*Math.cos(slope)-aft*Math.sin(slope)
      freeboard=Math.min(freeboard,y-cascade(Math.max(0,run)))
    }
  }
  if(j.index===2) aether=Math.min(aether,sim.position.length())
},()=>{})
assert.ok(approach<1 && aether<250 && pitch<-.32 && freeboard>0)
assert.deepEqual(cues.filter(c=>['thunder','singing','breaker','silence','ether'].includes(c)),
  ['thunder','singing','breaker','silence','ether'])
console.log('Black galley',report,{cleared,approach,aether,pitch,freeboard})

for(const z of [origin[2],0,-3000,11250]) {
  const edge=brink(z), pos=[edge+145,.5,z] as const
  const s=start(pos)
  const deck=s.vehicles.find(v=>v.kind==='galley')!
  deck.position.set(...pos).y=0
  s.vehicle=deck
  s.mode='aboard'
  s.yaw=s.facing=deck.yaw=Math.PI/2
  let gap=Infinity, turned=false
  for(let t=0;t<900;t++) {
    step(s,{forward:1})
    const d=deck.position.x-brink(deck.position.z)
    gap=Math.min(gap,d)
    turnBack(s)
    if(gap<43 && d>50) {turned=true;break}
  }
  assert.ok(gap>gangway('galley').hull.bow && turned,'keel at '+z+' gap '+gap)
  console.log('Turnback',z,gap)
}
