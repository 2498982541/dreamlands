import assert from 'node:assert/strict'
import { statSync } from 'node:fs'
import { Vector3 } from 'three'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import type { SiteDef } from '../../../src/core/site.ts'
import { site as rock, hall, pit } from '../../../src/regions/nameless-rock/site.ts'
import { site as city, centre, court, streets, wharf, quay } from '../../../src/regions/sarkomand/site.ts'
import { site as below } from '../../../src/regions/sarkomand-stair/site.ts'
import { circle, sides, type Point } from '../../../src/regions/sarkomand/masonry.ts'
import { route as slide } from '../../../src/routes/leng-slide/route.ts'
import { enterSpiral } from '../../../src/routes/sarkomand/surroundings.ts'
import { route as stair } from '../../../src/routes/sarkomand/route.ts'
import { docks } from '../../../src/terrain/decks.ts'
import { Controls } from '../../../src/travel/simulation.ts'
import { verifyLocation } from '../places/landmarks.ts'
import { endpoints } from '../routes/inventory.ts'
import { cross, embark } from '../routes/run.ts'
import { find, solids, start, step, terrain } from '../routes/slice.ts'

const sites=[city,below,rock]
for(const site of sites){
  const m=solids.find(s=>s.id===site.id)!.manifest
  for(const a of Object.values(site.anchors)) if(a.landmark) {
    const pivot=m.meshes.find(q=>q.name===a.landmark)!.position
    assert.deepEqual(pivot,a.position,a.landmark+' at the wrong pivot')
  }
  const files=new Set([...m.meshes.flatMap(p=>[...Object.values(p.lods).flat(),...p.cells??[]]),...m.textures,
    ...m.colliders,...m.silhouette.chunks].map(u=>u.path))
  const size=[...files,'manifest.json'].reduce((n,file)=>n+statSync('build/assets/sites/'+site.id+'/'+file).size,0)
  const max=Math.max(...m.meshes.map(p=>p.lods[0].reduce((n,c)=>n+c.triangles,0)))
  assert.ok(size<=60e6 && max<=150000)
  console.log(site.id,Math.round(size/1000),'kB, largest mesh',max)
}
const routes=[slide,stair].map(r=>r.fit(find,terrain))
for(const r of routes){
  endpoints(r,find,terrain)
  for(const back of r.reversible?[false,true]:[false]){
    const sim=start(find(back?r.to.site:r.from.site),back?r.to.frame:r.from.frame)
    sim.world.routes=routes
    embark(sim,r,back)
    const result=cross(sim,false,()=>{},()=>{})
    step(sim,{},25)
    assert.ok(sim.world.contact.grounded && !sim.falling && !sim.fade,r.id+' unsupported')
    console.log(r.id,back?'up':'down',result)
    sim.dispose()
  }
}

for(const site of [city,below]){
  const sim=start(site.origin,site.frame), upper=site===city
  sim.world.routes=routes
  for(let i=0;i<96 && !sim.journey;i++){
    step(sim,{forward:upper?1:-1})
    enterSpiral(sim,upper,...site.origin)
  }
  assert.equal(sim.journey?.route.id,stair.id)
  assert.equal(sim.journey.reverse,!upper)
  assert.ok(sim.position.distanceTo(sim.journey.position)<.5,'jump at first stair')
  sim.dispose()
}

for(const [site,spawn,move] of [[city,[0,.05,0],{right:-1}],[rock,[0,hall+.05,pit+8],{forward:1}]] as const){
  const sim=start(localToFrame(site,spawn))
  step(sim,{},16)
  step(sim,move,96)
  step(sim,{},145)
  assert.ok(sim.breakProgress!==undefined,site.id+' pit sealed')
  step(sim,{},260)
  assert.ok(sim.world.contact.grounded && sim.mode==='walk' && Math.abs(sim.position.y-site.origin[1]-spawn[1])<.24,
    site.id+' did not return to edge')
  sim.dispose()
}

let walks=0,metres=0
function walk(site:SiteDef,points:Point[],height:number) {
  const [[u,v]]=points
  const sim=start(localToFrame(site,[u,height,v]),site.frame)
  const c=new Controls(),p=sim.position
  sim.world.routes=routes
  sim.position.y=sim.world.contact.support(site.frame,p)
  const at=()=>site.id+' '+p.clone().sub(new Vector3(...site.origin)).toArray().map(v=>v.toFixed(2))
  assert.ok(Number.isFinite(p.y),'no support '+at())
  c.sprint=true
  step(sim,{},7)
  for(const [a,b] of points.slice(1)){
    const [x,,z]=localToFrame(site,[a,0,b])
    let best=Infinity,held=0
    while(Math.hypot(x-p.x,z-p.z)>.13){
      const d=Math.hypot(x-p.x,z-p.z)
      if(d<best-.025){best=d;held=0}
      assert.ok(++held<95,'stuck '+at()+' towards '+[a,b])
      const f=Math.min(1,Math.sqrt(22*d)/7.8)/d
      c.right=(x-p.x)*f
      c.forward=(p.z-z)*f
      const px=p.x,pz=p.z
      sim.step(c)
      metres+=Math.hypot(p.x-px,p.z-pz)
      assert.ok(!sim.fade && sim.mode==='run' && sim.velocity.y> -4,'lost footing '+at()+' towards '+[a,b])
    }
    c.right=c.forward=0
    for(let i=0;i<18;i++) sim.step(c)
    assert.ok(sim.world.contact.grounded && Math.hypot(p.x-x,p.z-z)<.46,'missed '+[a,b]+' at '+at())
  }
  walks++
  return sim
}

function both(site:SiteDef,points:Point[],from:number,to=from){
  for(const [path,h,wanted] of [[points,from,to],[points.toReversed(),to,from]] as const) {
    const sim=walk(site,path,h)
    const actual=sim.position.y-site.origin[1]
    assert.ok(Math.abs(actual-wanted)<.36,'wrong level '+actual+' at '+path.at(-1)+' expected '+wanted)
    sim.dispose()
  }
}
const radial=(r:number,a:number):Point=>{
  const [x,,z]=circle(a,r)
  return [x+centre,z]
}
for(const [a,d] of streets) {
  const end=a===wharf?quay-64:Math.min(104,d+10)
  both(city,[radial(21,a),radial(d,a),radial(end,a)],0,court(end,a))
}
const dock=docks.get(city.id)!
const local=([x,,z]:Vec3):Point=>[x-city.origin[0],z-city.origin[2]]
both(city,[local(dock.home.shore),local(dock.point(63)),radial(121,wharf)],-11.85,court(121,wharf))
both(city,[[-14,-8],[-18,-8],[-23,0],[-55,0]],0,6.125)
both(city,Array.from({length:41},(_,i)=>radial(i>=16 && i<=29?12.1:20,i*Math.PI/20)),0)
both(city,[[15,0],[9,0],[3,0],[0,0],[1,1],[2,5],[3,10]],0)
both(below,[[0,0],[0,-15],[0,-48]],0)
for(const s of sides){
  const path:Point[]=[[0,59],[32*s,59],[32*s,32],[49*s,32],[49*s,4],[0,4],[0,-52],
    [10*s,-58],[11*s,pit],[10*s,-76],[0,-84]]
  both(rock,path,1.25,hall)
  both(rock,[[0,61],[71*s,61]],1.25)
  both(rock,[[0,32],[70*s,32]],8.45)
  both(rock,[[49*s,4],[71*s,4]],15.65)
}
both(rock,[[0,59],[0,13]],1.25)
both(rock,[[0,4],[0,-19],[62,-19],[62,-96],[-62,-96],[-62,0],[0,0]],hall,96)
console.log(walks,'walks,',Math.round(metres),'m')
for(const s of sites) verifyLocation(s.id,s.frame,find(s.id))
