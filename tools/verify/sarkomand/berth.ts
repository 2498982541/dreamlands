import assert from 'node:assert/strict'
import { docks } from '../../../src/terrain/decks.ts'
import { berth, site } from '../../../src/regions/nameless-rock/site.ts'
import { start, step } from '../routes/slice.ts'

const home=docks.get('sarkomand')!,port=docks.get(site.id)
assert.ok(port,'Missing '+site.id+' in content/world/harbours.json')
assert.ok(Math.hypot(port.x-site.origin[0],port.z-site.origin[2]-berth)<.1)
const sim=start(home.home.shore)
for(const dock of [port,home]){
  step(sim,{act:true},54)
  assert.equal(sim.mode,'aboard')
  step(sim,{harbour:dock.id})
  let ticks=0
  while(sim.harbour){
    assert.ok(++ticks<11000,'stalled '+sim.position.toArray())
    step(sim)
  }
  const {x,z}=sim.position
  assert.ok(Math.hypot(x-dock.x,z-dock.z)<.2,dock.id+' could not moor')
  step(sim,{act:true},54)
  assert.equal(sim.mode,'walk')
  assert.ok(sim.world.contact.grounded)
  console.log(dock.id,(ticks/60).toFixed(2),'s',sim.position.toArray())
}
sim.dispose()
