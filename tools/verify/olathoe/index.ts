import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { Vector3 } from 'three'
import { localToFrame } from '../../../src/core/coordinates.ts'
import { unitLimit, uploadLimit } from '../../../src/core/assets.ts'
import type { Atlas } from '../../../src/life/data.ts'
import { group } from '../../../src/life/motion.ts'
import { axes, circuit, origin, pass, tower } from '../../../src/regions/olathoe/plan.ts'
import { groups } from '../../../src/regions/olathoe/voices.ts'
import { site as city } from '../../../src/regions/olathoe/site.ts'
import { ford } from '../../../src/regions/banof/site.ts'
import { walk } from '../hatheg/walk.ts'
import { solids, start } from '../routes/slice.ts'
import { verifyLocation } from '../places/landmarks.ts'

let triangles=0,calls=0
for(const id of Object.keys(origin)) {
  const site=solids.find(s=>s.id===id)!
  const dir='build/assets/sites/'+id+'/'
  const bytes=readdirSync(dir).reduce((n,file)=>n+statSync(dir+file).size,0)
  assert.ok(bytes<60e6)
  const pivot=site.anchors[site.owns[id]]
  verifyLocation(id,site.frame,localToFrame(site,pivot.position))
  const {manifest}=site
  assert.deepEqual(manifest.meshes.find(m=>m.name===pivot.landmark)!.position,pivot.position)
  for(const unit of [...manifest.textures,...manifest.colliders,...manifest.silhouette.chunks]) {
    assert.ok(unit.bytes<=unitLimit,unit.name)
  }
  for(const m of manifest.meshes) {
    assert.ok(m.lods[0].reduce((n,c)=>n+c.triangles,0)<=150000,m.name)
    const levels=Object.values(m.lods)
    for(const level of levels) for(const c of level) assert.ok(c.bytes<=unitLimit)
    for(const cell of m.cells??[]) assert.ok(cell.bytes<=unitLimit)
    // Even charging both variants of every cell, before frustum culling.
    const count=m.cells?.reduce((sum,c)=>sum+c.count,0)??1
    triangles+=2*count*Math.max(...levels.map(l=>l.reduce((n,c)=>n+c.triangles,0)))
    calls+=2*(m.cells?.length??1)*Math.max(...levels.map(l=>l.length))
  }
  assert.ok(manifest.silhouette.chunks.reduce((n,c)=>n+c.triangles,0)<=1500)
  for(const tree of site.colliders) {
    const p=tree.geometry.attributes.position
    let r=0
    for(let i=0;i<p.count;i++) r=Math.max(r,p.getX(i)**2+p.getZ(i)**2)
    assert.ok(r<=site.radius**2,id+' collider beyond contact radius')
  }
  console.log(id,(bytes/1e6).toFixed(2),'MB')
}
console.log('Baked geometry across six sites, visibility and colour',triangles,calls)
// Every copy at its finest level, which no frame draws. The limits of a frame are asserted on the frames below.
assert.ok(triangles<=5000000 && calls<=800)

const {models}:Atlas=JSON.parse(readFileSync('build/assets/life/people.json','utf8'))
const cast=groups.flatMap(g=>group(city,g,models[g.kind],'people'))
const {contact}=start(city.origin).world
const foot=new Vector3()
for(const actor of cast) {
  for(let i=0;i<(actor.still?1:256);i++) {
    actor.move(i*.2)
    const {x,y,z}=actor.body
    foot.set(x,y+.01,z)
    assert.ok(contact.clear('surface',foot),'blocked resident at '+foot.toArray())
    assert.ok(Math.abs(contact.support('surface',foot)-y)<.01,'raised resident at '+foot.toArray())
  }
}
console.log(cast.length,'residents')

function along(name:string,path:number[][],id:keyof typeof origin='olathoe') {
  const [x,y,z]=origin[id]
  const points=path.map(([a,b])=>[a+x,y,b+z] as const)
  walk(name,[...points,...points.slice(0,-1).reverse()])
}
along('Sarkis viaduct',[[32,377],[29,342],[4,276],[0,262],[0,0],[0,-38],[0,-62],...Array.from({length:16},(_,i)=>[13.6*Math.sin(i*Math.PI/8),13.6*Math.cos(i*Math.PI/8)-76])])
along('Banof gate to east gate',[[-116,0],[113,0]])
for(const x of axes) along('north gate '+x,[[x,-139],[x,-40],[x,40],[x>0?x:-28,45],[x>0?x:-28,94]])
for(const x of [-81,-60,58,81]) along('outer lane '+x,[[x,-94],[x,95]])
for(const x of [-20,-8,8,20]) along('square '+x,[[x,-38],[x,38]])
for(const z of [-35,39]) along('cross street '+z,[[-81,z],[81,z]])
for(const s of [-1,1]) {
  for(const z of [-97,-71]) along('northern ward '+s+' '+z,[[s*81,z],[s*32,z]])
  along('southern ward '+s,[[s*81,96],[s*4,96]])
}
along('tower lane',[[-59,47],[-28,47],[-28,82],[-28,94]])
along('west terrace',[[-81,71],[-60,71]])
along('east terrace',[[0,71],[82,71]])
along('citadel lane',[[-33,-98.4],[33,-98.4]])
along('Thapnen',[[0,96],[-28,96],[-28,83],...circuit.map(([x,,z])=>[x,z]),[-33,75.5],[-42,75.5],[tower[0],tower[2]]])
along('march',Array.from({length:159},(_,i)=>[pass(i*4+118).x,-118-i*4]))
along('breached gate',[[0,53],[0,-57]],'daikos')
along('fort',[[23,47],[23,4],[-23,4],[-23,50]],'daikos')
along('vapours',Array.from({length:45},(_,i)=>[ford(176-i*8),176-i*8]),'banof')
along('rift',Array.from({length:45},(_,i)=>[15*Math.sin((176-i*8)*.032),176-i*8]),'gnophkehs')

if(process.argv[2]) {
  const {frames,events,traffic}=JSON.parse(readFileSync(process.argv[2],'utf8'))
  assert.ok(frames.length>=12)
  assert.deepEqual(events,['slumber','ice','slumber','olathoe','slumber','ice','leave','olathoe'])
  assert.ok(traffic.uploaded<=uploadLimit && traffic.triangles<=2500000 && traffic.calls<=800)
  const failures:string[]=[]
  if(!(traffic.peak<=1.4e9 && traffic.targets<=520e6)) failures.push('GPU memory '+traffic.peak+' targets '+traffic.targets)
  for(const f of frames) {
    assert.deepEqual([f.width,f.height,f.samples],[2560,1440,4])
    assert.ok(f.calls>0 && f.calls<=800 && f.triangles>0 && f.triangles<=2500000)
    if(!(f.median>0&&f.median<=9)) failures.push(f.name+' '+f.median+' ms')
    if(f.name==='15-polaris'||f.name==='20-watch') {
      for(let i=0;i<3;i++) assert.ok(Math.abs(f.feet[i]-origin.olathoe[i]-tower[i])<.45)
    }
    if(f.name==='16-after') assert.ok(Math.abs(f.feet[1]-origin.olathoe[1])<.05)
  }
  console.log(traffic)
  assert.deepEqual(failures,[])
}
