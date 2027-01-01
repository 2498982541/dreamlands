import assert from 'node:assert/strict'
import { readFileSync,readdirSync,statSync } from 'node:fs'
import { unitLimit,uploadLimit } from '../../../src/core/assets.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import type { SiteDef } from '../../../src/core/site.ts'
import { site as sarnath } from '../../../src/regions/sarnath/site.ts'
import { site as ib } from '../../../src/regions/ib/site.ts'
import { site as akurion } from '../../../src/regions/akurion/site.ts'
import { temples } from '../../../src/regions/sarnath/feast.ts'
import { east,ford,gibbous,spit } from '../../../src/regions/sarnath/plan.ts'
import { town, lane } from '../../../src/regions/ilarnek/plan.ts'
import { district } from '../../../src/regions/ilarnek/district.ts'
import { house } from '../../../src/regions/ilarnek/workshop.ts'
import { road } from '../../../src/terrain/lines.ts'
import { chartX,chartZ } from '../../../src/terrain/field.ts'
import paths from '../../../content/world/roads.json' with {type:'json'}
import { walk } from '../hatheg/walk.ts'
import { verifyLocation } from '../places/landmarks.ts'
import { solids } from '../routes/slice.ts'

function trip(site:SiteDef,name:string,path:number[][]) {
  const way=path.map(([x,z])=>localToFrame(site,[x,0,z]))
  walk(site.id+' '+name,[...way,...way.slice(0,-1).reverse()])
}

function check(site:SiteDef){
  const {id,frame,owns,anchors}=site
  const path='build/assets/sites/'+id+'/'
  const bytes=readdirSync(path).reduce((n,p)=>n+statSync(path+p).size,0)
  const {manifest,colliders}=solids.find(s=>s.id===id)!
  assert.ok(bytes<=60e6,id)
  verifyLocation(id,frame,localToFrame(site,anchors[owns[id]].position))
  for(const wall of colliders){
    const p=wall.geometry.attributes.position
    let span=0
    for(let i=0;i<p.count;i++)span=Math.max(span,Math.hypot(p.getX(i),p.getZ(i)))
    assert.ok(span<=site.radius,id+' collider at '+span+' m')
  }
  let reflected=0,calls=0
  for(const m of manifest.meshes){
    const n=m.lods[0].reduce((sum,c)=>sum+c.triangles,0)
    assert.ok(n<=150000,m.name)
    if(m.name==='feast'||m.name==='rock-reflection'){
      reflected+=n
      calls+=m.lods[0].length
    }
    for(const chunks of Object.values(m.lods))for(const c of chunks)assert.ok(c.bytes<=unitLimit,m.name)
  }
  assert.ok(reflected<=150000&&calls<=120)
  assert.ok(manifest.silhouette.chunks.reduce((n,c)=>n+c.triangles,0)<=1500)
  console.log(id,bytes,'bytes',reflected,'reflection triangles',calls,'calls')
}

assert.equal(temples.length,17)
assert.equal(Math.max(...temples.map(p=>p[2])),450)
for(const phase of [.03,.24,.5,.76,.95])assert.equal(gibbous(23,phase),0)
for(const phase of [.36,.63]){
  assert.equal(gibbous(11,phase),0)
  assert.equal(gibbous(23,phase),1)
}
for(const s of [sarnath,ib,akurion])check(s)
trip(sarnath,'western point',[...spit,[-92.6,96]])
trip(sarnath,'idol',[[0,-20],[-4,-7],[-3,-2],[-3,4],[-7,8],[-10,3],[-10,-4]])
trip(sarnath,'eastern shore',east)
trip(sarnath,'ford to Akurion',ford)
trip(akurion,'ledge',[[0,0],[6,-8],[5,-19],[2,-31],[0,-47],[7,-62]])
trip(ib,'grey stones',[[-8,-18],[0,-10],[0,1],[1,8],[-7,10],[-13,4],[-12,-6]])
for(const id of ['ilarnek','thraa','kadatheron'] as const){
  const s=town(id)
  check(s)
  trip(s,'road',[-85,-60,-32,0,32,60,85].map(z=>[lane(id,z),z]))
  trip(s,'hall and market',[[-44,0],[-30,0],[-19,0],[-8,0],[0,0],[10,0],[27,0],[44,0]])
  trip(s,'stalls',[[0,0],[7,-4],[13,-4],[16,0],[13,4],[7,4],[0,0]])
  const houses=district(id)
  const plans=Array.from({length:4},(_,k)=>house(id,k))
  for(const [i,{x,z,yaw,kind,market}] of houses.entries()){
    const {door,d}=plans[kind],r=d/2+1.26
    const u=x+r*Math.sin(yaw)+door*Math.cos(yaw)
    const v=z+r*Math.cos(yaw)-door*Math.sin(yaw)
    const street=market?[u,0]:[lane(id,v),v]
    trip(s,'door '+i,[street,[u,v]])
  }
}
const line=road(paths.Mnar),route:Vec3[]=[]
for(let i=0;i<line.length;i+=2)route.push([chartX(line[i]),0,chartZ(line[i+1])])
walk('Ai to the lake',route.toReversed())
walk('return to Kadatheron',route)

if(process.argv[2]){
  const {frames,traffic,events}=JSON.parse(readFileSync(process.argv[2],'utf8'))
  assert.ok(frames.length>=12&&traffic.controlled&&traffic.count>=frames.length)
  assert.ok(events.includes('gibbous')&&events.includes('green-mist'))
  console.log(traffic)
  const failures:string[]=[]
  for(const [key,limit] of Object.entries({calls:800,triangles:2500000,peak:1400000000,targets:520000000,bytes:uploadLimit}))
    if(!(traffic[key]<=limit))failures.push(key+' '+traffic[key])
  const seen=new Map<string,Record<string,{triangles:number}>>()
  for(const {label,width,height,samples,median,triangles,calls,passes} of frames){
    seen.set(label,passes)
    console.log(label,median,'ms',triangles,'triangles',calls,'calls')
    assert.deepEqual([width,height,samples],[2560,1440,4])
    if(!(median>0&&median<=9))failures.push(label+' '+median+' ms')
  }
  // Identical camera on either side of the phase change. Only the
  // offscreen draw in the pre-pass may acquire the city triangles.
  const full=seen.get('full')!,feast=seen.get('feast')!
  const thin=seen.get('thin-moon')!
  assert.ok(feast.shadow.triangles>full.shadow.triangles)
  assert.equal(full.shadow.triangles,thin.shadow.triangles)
  for(const pass of ['visibility','colour'])assert.equal(feast[pass].triangles,full[pass].triangles)
  assert.deepEqual(failures,[])
}
