import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DoubleSide, Ray, Vector3 } from 'three'
import type { Vec3 } from '../../../src/core/frames.ts'
import { city, crag, foot, mouth, tower, vale } from '../../../src/regions/pnath/plan.ts'
import { trail } from '../../../src/regions/flaunth/plan.ts'
import { avenue, columns, end, radius, roads, streets } from '../../../src/regions/gug-city/avenue.ts'
import { warrens } from '../../../src/regions/ghoul-crag/plain.ts'
import { route as gaunts } from '../../../src/routes/night-gaunts/route.ts'
import { route as ladder } from '../../../src/routes/ladder/route.ts'
import { route as stair } from '../../../src/routes/koth/route.ts'
import { enter } from '../../../src/routes/koth/stair.ts'
import { route as well } from '../../../src/routes/leng-well/route.ts'
import { tunnel } from '../../../src/routes/scenery.ts'
import { Controls } from '../../../src/travel/simulation.ts'
import { verifyLocation } from '../places/landmarks.ts'
import { endpoints } from '../routes/inventory.ts'
import { cross, embark } from '../routes/run.ts'
import { find, solids, start, terrain } from '../routes/slice.ts'

const sites=['pnath','thok','ghoul-crag','gug-city','koth','zin','sterile-lake','underground-sea','fungus-forest','flaunth']
const routes=[gaunts,ladder,stair,well].map(r=>r.fit(find,terrain))
const [,rope,towerStair]=routes
const map:Vec3=[0,0,0]

function walker(base:Vec3,x=0,z=0) {
  const a=base[0]+x,b=base[2]+z
  const sim=start([a,terrain.sample.height('underworld',a,b),b],'underworld')
  sim.world.routes=routes
  const p=sim.position,c=new Controls()
  const last=p.clone()
  let length=0
  function settle(){
    c.forward=0
    for(let i=0;i<42;i++) sim.step(c)
    assert.ok(sim.world.contact.grounded,'unsupported at '+p.toArray())
  }
  function go(base:Vec3,u:number,v:number){
    const x=base[0]+u,z=base[2]+v
    let best=Infinity,stuck=0
    for(;;){
      const gap=Math.hypot(x-p.x,z-p.z)
      if(gap<.36) break
      if(gap<best-.02){best=gap;stuck=0}
      assert.ok(stuck++<125,'blocked at '+p.toArray()+' going to '+[x,z])
      sim.yaw=Math.atan2(p.x-x,p.z-z)
      c.forward=1
      c.sprint=gap>1.6
      last.copy(p)
      sim.step(c)
      const d=p.distanceTo(last)
      assert.ok(d<.38 && sim.breakProgress===undefined,'fall at '+last.toArray()+' to '+p.toArray())
      length+=d
    }
  }
  settle()
  return {sim,p,c,go,settle,get length(){return Math.round(length)}}
}

function joins(){
  for(const id of sites){
    const s=solids.find(s=>s.id===id)!
    verifyLocation(id,s.frame,s.origin,s.terrain && terrain.sample(s.frame,s.origin[0],s.origin[2]).height)
    if(s.terrain)assert.ok(s.colliders.length,id+' cannot activate its patch')
    for(const mesh of s.manifest.meshes){
      const tris=mesh.lods[0].reduce((sum,c)=>sum+c.triangles,0)
      assert.ok(tris<=60000,id+'/'+mesh.name+' hero budget')
    }
    const mark=s.anchors[s.owns[id]]
    const m=s.manifest.meshes.find(m=>m.name===mark.landmark)!
    assert.deepEqual(m.position,mark.position,id)
  }
  for(const r of routes){
    endpoints(r,find,terrain)
    for(const reverse of r.reversible?[false,true]:[false]){
      const sim=start(city,'underworld')
      sim.world.routes=routes
      embark(sim,r,reverse)
      const result=cross(sim,false,()=>{},()=>{})
      for(let i=0;i<90;i++) sim.step(new Controls())
      assert.ok(sim.world.contact.grounded,r.id+' landing')
      console.log(r.id,reverse?'reverse':'forward',result)
    }
  }
  const ray=new Ray(new Vector3(),new Vector3(0,-1,0))
  for(const [i,part] of towerStair.segments.entries()){
    const steps=tunnel(towerStair).colliders[2*i]
    for(let d=0;d<part.length;d+=.05){
      ray.origin.set(...part.sample(d).position).add(part.offset).y++
      const hit=steps.raycastFirst(ray,DoubleSide)
      assert.ok(hit && Math.abs(hit.distance-1)<.005,'lost ramp at '+d)
    }
  }
}

function valley(){
  const w=walker(vale)
  w.go(vale,0,foot+.45)
  w.settle()
  w.c.act=true
  w.sim.step(w.c)
  assert.equal(w.sim.journey?.route,rope)
  cross(w.sim,false,()=>{},()=>{})
  w.settle()
  w.go(crag,0,-91)
  w.go(crag,159,-91)
  w.go(crag,221,-218)
  w.go(city,-314,525)
  w.go(city,-214,240)
  w.go(city,0,240)
  w.go(city,0,0)
  w.settle()
  console.log('bones, ladder, plain, cemetery to city',w.length,'m')
  for(const [x,z,a] of warrens){
    const dx=12*Math.sin(a),dz=12*Math.cos(a)
    assert.ok(Math.abs(terrain.sample.height('underworld',crag[0]+x,crag[2]+z)-crag[1])<.15,'buried burrow')
    walker(crag,x+dx,z+dz).go(crag,x-dx,z-dz)
  }
}

function town(){
  let length=0
  for(let i=1;i<columns.length;i++){
    const x=(columns[i-1]+columns[i])/2
    const w=walker(city,x,22)
    for(let z=16;z>=-678;z-=8) w.go(city,x+avenue(z),z)
    length+=w.length
  }
  for(let j=1;j<roads.length;j++){
    const z=(roads[j-1]+roads[j])/2
    const w=walker(city,avenue(z)-196,z)
    w.go(city,avenue(z)+247,z)
    length+=w.length
  }
  for(const t of streets){
    const dx=Math.sin(t.yaw),dz=Math.cos(t.yaw),r=radius[t.form]
    const w=walker(city,t.x+dx*(r+6),t.z+dz*(r+6))
    w.go(city,t.x+dx*(r+1.88),t.z+dz*(r+1.88))
    w.settle()
    length+=w.length
  }
  for(const z of [146,240]){
    const w=walker(city,-175,z)
    w.go(city,175,z)
    length+=w.length
  }
  const w=walker(city)
  for(let z=-10;z>end+30;z-=10) w.go(city,avenue(z),z)
  w.go(tower,0,6.42)
  enter(w.sim)
  assert.equal(w.sim.journey?.route,towerStair)
  w.c.forward=1
  for(let i=0;i<100;i++) w.sim.step(w.c)
  assert.ok(w.p.y>tower[1]+1 && w.p.z<tower[2]+7)
  const stair=walker(tower,0,12)
  stair.go(tower,0,-32)
  stair.settle()
  assert.ok(stair.p.y>tower[1]+29)
  console.log('6 avenues, 11 cross streets, 2 aisles,',streets.length,'doors, stair',length+w.length+stair.length,'m')
}

function caves(){
  const w=walker(city,0,308)
  w.go(city,248,308)
  w.go(mouth,0,40)
  w.go(mouth,0,0)
  w.go(mouth,-9,-36)
  w.go(mouth,0,0)
  w.go(mouth,0,105)
  console.log('road to Zin, vault and return',w.length,'m')
}

function shores(){
  const grove=find('fungus-forest'),lake=find('sterile-lake'),sea=find('underground-sea')
  const west=walker(crag,0,-91)
  west.go(crag,-218,-91)
  west.go(map,-5370,-1580)
  west.go(map,-5370,2620)
  west.go(lake,-455,-501)
  west.go(lake,0,-533)
  const w=walker(grove,-270,0)
  w.go(grove,0,0)
  w.go(grove,0,144)
  w.go(grove,0,-145)
  w.go(grove,0,0)
  w.go(grove,161,0)
  w.go(grove,-158,0)
  w.go(lake,500,-533)
  w.go(lake,0,-533)
  w.go(lake,0,-194)
  w.settle()
  w.go(lake,0,-486)
  const s=walker(crag,0,-91)
  s.go(crag,159,-91)
  s.go(crag,220,-142)
  s.go(sea,0,774)
  s.go(sea,0,306)
  s.settle()
  s.go(sea,0,707)
  console.log('western path, fungus forest, lake and sea',west.length+w.length+s.length,'m')
}

function mountain(){
  const base=find('flaunth')
  const w=walker(city,198,-604)
  w.go(map,-2207,-2824)
  w.go(map,-1761,-3300)
  w.go(map,base[0]+trail(-41/1200)[0],-3300)
  for(let i=-41;i<=0;i++){
    const [x,,z]=trail(i/1200)
    w.go(base,x,z)
  }
  for(let i=1;i<=1600;i++){
    const [u,,v]=trail(i/1600)
    w.go(base,u,v)
  }
  w.settle()
  assert.ok(w.p.y>1300)
  const rim=w.p.y
  function around(i:number) {
    const a=Math.PI*i/80
    w.go(base,87.8*Math.sin(a),-87.8*Math.cos(a))
  }
  for(let i=0;i<=80;i++) around(i)
  w.go(base,0,43)
  w.settle()
  assert.ok(w.p.y<1230)
  for(let i=80;i>=0;i--) around(i)
  w.go(base,0,-91)
  w.settle()
  assert.ok(w.p.y>1300)
  console.log('Flaunth, crater and return',w.length,'m to',rim.toFixed(2))
}

interface Sample {
  name:string
  calls:number
  triangles:number
  median:number
  uploaded:number
  msaa:number
  counts:Record<string,number>
}

function pictures(file:string){
  const {frames,log,view,maxUpload}:{frames:Sample[],log:[number,string,string][],view:number[],maxUpload:number}=
    JSON.parse(readFileSync(file,'utf8'))
  assert.deepEqual(view,[2560,1440])
  assert.ok(maxUpload<=2000000,'streaming upload '+maxUpload)
  assert.ok(frames.length>=12)
  for(const target of ['thok/granite-pinnacles','gug-city/round-towers']){
    assert.ok(frames.some(f=>f.counts[target]>=.012*view[0]*view[1]),target+' hidden')
  }
  for(const target of ['thok/death-fire','ghoul-crag/hound','gug-city/claws','koth/sign-of-koth','koth/worn-rubble',
    'koth/giant-treads','zin/ghast-eyes-0','flaunth/fountain']){
    assert.ok(frames.some(f=>f.counts[target]>=5),target+' hidden')
  }
  const anchors:{name:string,share:number,error:number,calls:number,triangles:number}[]=
    JSON.parse(readFileSync(join(dirname(file),'anchors.json'),'utf8'))
  assert.deepEqual(anchors.map(a=>a.name).sort(),sites.slice().sort())
  for(const a of anchors){
    assert.ok(a.error<.002 && a.share>0 && a.calls<=800 && a.triangles<=2500000,JSON.stringify(a))
  }
  for(const [site,...sequence] of [['pnath','heave','rustle','touch'],['gug-city','breath','silence'],['zin','eyes','more-eyes']]){
    const events=log.filter(e=>e[1]===site && sequence.includes(e[2])).map(e=>e[2])
    assert.deepEqual(events.slice(0,sequence.length),sequence,site)
  }
  const reload=join(dirname(file),'resume.json')
  const [saved,loaded,moved,oldPitch,pitch]=JSON.parse(readFileSync(reload,'utf8'))
  assert.deepEqual(saved,loaded)
  assert.ok(moved[1]>loaded[1]+1 && Math.abs(oldPitch-pitch)<.02,'climb interrupted')
  console.log(anchors.length,'landmarks, peak upload',maxUpload,'bytes')
  console.log(frames.length,'1440p views, worst median',Math.max(...frames.map(f=>f.median)),
    'ms, peak triangles',Math.max(...frames.map(f=>f.triangles)),'calls',Math.max(...frames.map(f=>f.calls)))
  assert.ok(frames.filter(f=>f.calls<=500 && f.triangles<=1500000).length>=frames.length*.9)
  const violations=frames.filter(f=>!(f.msaa===4 && f.calls<=800 && f.triangles<=2500000 && f.uploaded<=2000000 && f.median<=9))
  assert.deepEqual(violations.map(({name,msaa,calls,triangles,uploaded,median})=>
    ({name,msaa,calls,triangles,uploaded,median})),[],'frame limits')
}

const checks={joins,valley,town,caves,shores,mountain}
const names=process.argv.slice(2)
for(const [name,run] of Object.entries(checks)) if(!names.length || names.includes(name)) run()
for(const file of names.filter(n=>n.endsWith('.json'))) pictures(file)
