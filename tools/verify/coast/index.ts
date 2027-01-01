import assert from 'node:assert/strict'
import { awaken } from '../../../src/regions/thalarion/street.ts'
import { localToFrame, frameToLocal } from '../../../src/core/coordinates.ts'
import type { SiteDef } from '../../../src/core/site.ts'
import { site as zar, gardens } from '../../../src/regions/zar/site.ts'
import { site as thalarion } from '../../../src/regions/thalarion/site.ts'
import { site as xura, arbours } from '../../../src/regions/xura/site.ts'
import { site as town, crossings, road } from '../../../src/regions/sona-nyl/site.ts'
import { site as capes } from '../../../src/regions/crystal-headlands/site.ts'
import { houses,halls } from '../../../src/regions/sona-nyl/bake.ts'
import { docks } from '../../../src/terrain/decks.ts'
import { start,step,terrain } from '../routes/slice.ts'
import { verifyLocation } from '../places/landmarks.ts'

type Point=[number,number]
const places=[zar,thalarion,xura,town,capes]
for(const site of places) {
  const anchor=site.anchors[site.owns[site.id]]
  const position=localToFrame(site,anchor.position)
  verifyLocation(site.id,site.frame,position)
  const sim=start(position)
  step(sim,{},40)
  assert.ok(sim.position.distanceTo(sim.position.clone().set(...position))<.36 && sim.world.contact.grounded,site.id)
  console.log(site.id,'supported at',sim.position.y.toFixed(2))
}

let metres=0,paths=0
function walk(site:SiteDef,name:string,points:Point[],pier=false) {
  const [x,z]=points[0]
  const first=localToFrame(site,[x,0,z])
  const h=pier?1.15:terrain.sample.height(site.frame,first[0],first[2])
  const sim=start([first[0],h+.27,first[2]])
  const p=sim.position
  const where=()=>name+' at '+frameToLocal(site,p.toArray()).map(n=>n.toFixed(2))
  step(sim,{},25)
  if(pier) {
    assert.equal(sim.interaction()?.kind,'board',where())
    step(sim,{act:true},61)
    assert.equal(sim.interaction()?.kind,'leave',where())
    step(sim,{act:true},61)
    assert.equal(sim.mode,'walk',where())
  }
  for(const [a,b] of points.slice(1).concat(points.slice(0,-1).reverse())) {
    const [u,,v]=localToFrame(site,[a,0,b])
    let best=Infinity,stalled=0
    for(;;) {
      const dx=u-p.x,dz=v-p.z,d=Math.hypot(dx,dz)
      if(d<.35) break
      if(d<best-.025) { best=d; stalled=0 }
      assert.ok(stalled++<100,where()+' stuck heading for '+[a,b])
      sim.yaw=Math.atan2(-dx,-dz)
      const {x,y,z}=p
      step(sim,{forward:1,sprint:d>1.8})
      assert.ok(sim.mode==='run'||sim.mode==='walk',where()+' '+sim.mode)
      assert.ok(p.y>=y-.33 && p.y>.3,where()+' dropped')
      metres+=Math.hypot(p.x-x,p.z-z)
    }
  }
  step(sim,{},35)
  assert.ok(sim.world.contact.grounded && Math.abs(p.y-h)<.36,where()+' return')
  if(pier) assert.equal(sim.interaction()?.kind,'board',where())
  paths++
}

function berth(site:SiteDef):Point {
  const [, ,z]=frameToLocal(site,docks.get(site.id)!.home.shore)
  return [0,z]
}
walk(zar,'Zar dock to summit',[berth(zar),[0,0],[0,-175]],true)
for(const [x,z,,w] of gardens) walk(zar,'temple',[[x,z+10*w],[x,z-10*w]])
walk(thalarion,'Akariel',[berth(thalarion),[0,178],[0,74],[0,-45]],true)
walk(xura,'flower walk',[[0,180],[0,147],[0,0]])
for(const [x,z,w] of arbours) walk(xura,'arbour',[[x,z+7.4*w],[x,z-7.4*w]])
const white:Point[]=[berth(town)]
for(let z=534;z>=-670;z-=4) white.push([road(z),z])
walk(town,'white walk',white,true)
for(const z of crossings) walk(town,'garden street',[[-99,z],[99,z]])
for(const [x,z] of halls.concat(houses)) walk(town,'pagoda',[[x,z+7],[x,z-7]])
console.log('Walked both ways on',paths,'courses,',Math.round(metres),'m')

const sleeper=start(localToFrame(thalarion,[0,31,-39]))
sleeper.yaw=thalarion.yaw
for(let i=0;i<89;i++) {
  step(sleeper,{forward:1,sprint:true})
  awaken(sleeper)
  if(sleeper.mode==='waking') break
}
assert.equal(sleeper.mode,'waking')
step(sleeper,{},65)
assert.equal(sleeper.frame,'threshold')
assert.equal(sleeper.mode,'walk')
console.log('End of the great street wakes at the Gate')

const ship=start(docks.get('zar')!.home.shore)
step(ship,{},20)
step(ship,{act:true},60)
for(const id of ['thalarion','sona-nyl','zar']) {
  step(ship,{harbour:id})
  let crossed=false
  for(let t=0;t<24000 && ship.harbour;t++) {
    step(ship)
    const [x,,z]=frameToLocal(capes,ship.vehicle!.position.toArray())
    if(Math.abs(x)<103 && Math.abs(z-134)<2) crossed=true
  }
  const dock=docks.get(id)!, {socket}=ship.vehicle!.home!==id && dock.visitor || dock.home, hull=ship.vehicle!.position
  assert.ok(Math.hypot(hull.x-socket[0],hull.z-socket[2])<2,id)
  if(id==='sona-nyl') assert.ok(crossed,'Missed the arch')
  assert.equal(ship.interaction()?.kind,'leave')
  console.log('Moored at',id,Math.round(ship.time),'s')
}
