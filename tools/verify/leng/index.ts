import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { SiteDef } from '../../../src/core/site.ts'
import { bend, site as leng } from '../../../src/regions/leng/site.ts'
import type { Point } from '../../../src/regions/leng/stone.ts'
import { site as monastery, trailhead } from '../../../src/regions/monastery/site.ts'
import { cell, gateway, hallWay, ways } from '../../../src/regions/monastery/plan.ts'
import { site as valley } from '../../../src/regions/valley-spiders/site.ts'
import { route as slide } from '../../../src/routes/leng-slide/route.ts'
import { route as well } from '../../../src/routes/leng-well/route.ts'
import { Controls } from '../../../src/travel/simulation.ts'
import { verifyLocation } from '../places/landmarks.ts'
import { endpoints } from '../routes/inventory.ts'
import { cross } from '../routes/run.ts'
import { find, start, terrain } from '../routes/slice.ts'
import { solid } from '../world/solid.ts'

for(const site of [leng,monastery,valley]){
  const {manifest:m}=solid(site)
  verifyLocation(site.id,site.frame,find(site.id))
  const files=new Set([...m.meshes.flatMap(p=>[...Object.values(p.lods).flat(),...p.cells??[]]),...m.textures,
    ...m.colliders,...m.silhouette.chunks].map(u=>u.path))
  const size=[...files,'manifest.json'].reduce((sum,p)=>sum+statSync('build/assets/sites/'+site.id+'/'+p).size,0)
  const max=Math.max(...m.meshes.map(p=>p.lods[0].reduce((sum,c)=>sum+c.triangles,0)))
  assert.ok(size<=60e6 && max<=150000)
  console.log(site.id,Math.round(size/1000),'kB, largest mesh',max)
}
const routes=[slide,well].map(r=>r.fit(find,terrain))
for(const r of routes) endpoints(r,find,terrain)
let length=0,walks=0
function walk(site:SiteDef,points:Point[]) {
  const [[u,v]]=points
  const [x,,z]=localToFrame(site,[u,0,v])
  const sim=start([x,terrain.sample(site.frame,x,z).height,z])
  sim.world.routes=routes
  sim.position.y=sim.world.contact.support(site.frame,sim.position)
  const c=new Controls(),p=sim.position
  c.sprint=true
  const at=()=>[p.x-site.origin[0],p.y-site.origin[1],p.z-site.origin[2]].map(n=>n.toFixed(2)).join(' ')
  const tick=()=>{
    const x=p.x,z=p.z
    sim.step(c)
    length+=Math.hypot(p.x-x,p.z-z)
    assert.ok(!sim.fade && !sim.falling && sim.mode==='run',site.id+' lost footing at '+at())
  }
  for(const [a,b] of points.slice(1)){
    const [x,,z]=localToFrame(site,[a,0,b])
    let best=Infinity,stuck=0
    while(Math.hypot(p.x-x,p.z-z)>.14){
      const d=Math.hypot(p.x-x,p.z-z)
      if(d<best-.018) { best=d; stuck=0 }
      assert.ok(++stuck<100,site.id+' held at '+at()+' towards '+[a,b])
      const f=Math.min(1,Math.sqrt(24*d)/7.8)/d
      c.right=(x-p.x)*f
      c.forward=(p.z-z)*f
      tick()
    }
    c.right=c.forward=0
    for(let i=0;i<18;i++) tick()
    assert.ok(sim.world.contact.grounded && Math.hypot(p.x-x,p.z-z)<.38,site.id+' missed '+[a,b]+' at '+at())
  }
  walks++
  return sim
}
function both(site:SiteDef,points:Point[]){
  walk(site,points)
  walk(site,points.toReversed())
}
both(leng,[[74,52],...bend.slice(1,-1),[-55,91]])
both(leng,[[26,18],[0,0],[-26,42]])
both(leng,[[23,15],[15,8],[5,4],[-5,2],[-14,-3],[-27,-2],[-29,-11],[-25,-19]])
both(leng,[[18,8],[12,1],[7,-13],[0,-13],[-8,-19],[-12,-9],[-8,3]])
both(leng,[[36,-15],[23,-15],[11,-15],[7,-23],[0,-25],[-12,-23],[-26,-28]])
both(leng,[[-10,28],[-17,14],[-21,8],[-21,-1]])
both(monastery,[[66,-108],[30,-49],[21,-35],gateway])
both(monastery,[[66,-108],...trailhead.slice(1,-1),[9,104]])
both(monastery,[[9,104],[4,51],[3,32],[-26,26],[-26,-27],[21,-30],gateway])
const main=[gateway,...ways[0].map(cell),...hallWay.slice(1)]
both(monastery,main)
for(const path of ways.slice(1)) both(monastery,path.map(cell))
for(const sign of [-1,1]) both(monastery,[[-9,9],[-9+6*sign,5],[-9+6*sign,-3],[-9+5*sign,-4],[-9+3.9*sign,-5.28],[-9+3.05*sign,-5.28],
  [-9+2.05*sign,-5.59],[-9+2*sign,-6.73],[-9+2.09*sign,-7.89]])
both(valley,[[6,63],[6,27],[4,12],[3,4],[4,-7],[2,-19],[2,-42]])
both(valley,[[-6,32],[-7,11],[3,5],[9,-18]])
const entries:Point[][]=[[[6,-7.5],[6,0]],[[-9,8],[-5,5.8],[-3,3],[-5,1.41],[-6,0]]]
for(const [i,path] of entries.entries()){
  const sim=walk(monastery,path)
  const action=sim.interaction()
  assert.ok(action?.kind==='passage' && action.route===routes[i])
  sim.depart()
  console.log(routes[i].id,cross(sim,false,()=>{},()=>{}))
}

// A misstep at the lip must drop into the shaft and return to a walkable edge.
const fall=walk(monastery,[[-9,7.4],[-9,3.46]])
const input=new Controls()
input.forward=1
let depth=0
for(let i=0;i<540;i++){
  fall.step(input)
  if(fall.falling) input.forward=0
  depth=Math.max(depth,monastery.origin[1]-fall.position.y)
}
assert.ok(depth>40 && !fall.dark && fall.world.contact.grounded)
assert.ok(fall.position.z-monastery.origin[2]>=2.72)
console.log('pit drop',depth.toFixed(2),'m, returned to lip')
console.log(walks,'walks,',Math.round(length),'metres')
