import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { unitLimit, uploadLimit } from '../../../src/core/assets.ts'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import type { SiteDef } from '../../../src/core/site.ts'
import { site as hatheg } from '../../../src/regions/hatheg/site.ts'
import { site as mountain } from '../../../src/regions/hatheg-kla/site.ts'
import { foot, route, roadPoint } from '../../../src/regions/hatheg-kla/plan.ts'
import { site as lerion } from '../../../src/regions/mt-lerion/site.ts'
import { ascent, source, valley } from '../../../src/regions/mt-lerion/plan.ts'
import { site as nir } from '../../../src/regions/nir/site.ts'
import { dimensions } from '../../../src/regions/nir/cottage.ts'
import { country } from '../../../src/regions/nir/plan.ts'
import { site as desert } from '../../../src/regions/stony-desert/site.ts'
import { verifyLocation } from '../places/landmarks.ts'
import { solids } from '../routes/slice.ts'
import { walk } from './walk.ts'

function roundTrip(site:SiteDef,name:string,points:number[][]) {
  const path=points.map(([x,z])=>localToFrame(site,[x,0,z]))
  walk(site.id+' '+name,[...path,...path.slice(0,-1).reverse()])
}

for(const site of [mountain,desert,nir,hatheg,lerion]) {
  const dir='build/assets/sites/'+site.id
  const bytes=readdirSync(dir).reduce((sum,name)=>sum+statSync(join(dir,name)).size,0)
  console.log(site.id,(bytes/1e6).toFixed(1),'MB')
  assert.ok(bytes<=60e6)
  verifyLocation(site.id,site.frame,localToFrame(site,site.anchors[site.owns[site.id]].position))
  const {colliders,manifest}=solids.find(s=>s.id===site.id)!
  for(const m of manifest.meshes) {
    assert.ok(m.lods[0].reduce((sum,c)=>sum+c.triangles,0)<=150_000,m.name)
    for(const chunks of Object.values(m.lods)) for(const chunk of chunks) assert.ok(chunk.bytes<=unitLimit,m.name)
  }
  assert.ok(manifest.silhouette.chunks.reduce((sum,c)=>sum+c.triangles,0)<=1500)
  for(const tree of colliders) {
    const p=tree.geometry.attributes.position
    let extent=0
    for(let i=0;i<p.count;i++) extent=Math.max(extent,p.getX(i)**2+p.getZ(i)**2)
    assert.ok(extent<=site.radius**2,site.id+' collider beyond contact radius')
  }
}
const bridge:Vec3=[-1408,51,3488]
const road=route.map(p=>localToFrame(mountain,p))
const toe=roadPoint(foot)
const split=route.findIndex(([x,,z])=>x===toe[0]&&z===toe[2])
assert.ok(split>0)
for(const site of [nir,hatheg]) {
  const {walk:point,well,cottages}=country(site===nir)
  assert.ok(cottages.length>=10&&cottages.length<=15)
  const street=Array.from({length:22},(_,i)=>localToFrame(site,point(0,-60+i*4)))
  if(site===nir) street.unshift([-976,0,3056])
  street.push(bridge)
  walk(site.id+' to Ulthar',street)
  walk('Ulthar to '+site.id,street.toReversed())
  for(const [i,{x,z,yaw,kind}] of cottages.entries()){
    const {end,w,d}=dimensions(kind)
    const offset=end?kind===1?1.28:-1.51:-.17
    const r=(end?w:d)*.5+1
    const step=localToFrame(site,[x+r*Math.sin(yaw)+offset*Math.cos(yaw),0,z+r*Math.cos(yaw)-offset*Math.sin(yaw)])
    const lane=localToFrame(site,point(0,z))
    walk(site.id+' doorstep '+(i+1),[lane,step,lane])
  }
  const [a,,b]=well
  const [x]=point(0,b)
  roundTrip(site,'well',[[x,b],[a-2*Math.sign(a),b]])
}
roundTrip(nir,'east fold',[[0,31],[18.9,31],[20,27],[27,27]])
roundTrip(nir,'west fold',[[8,0],[-10,0],[-17,-18],[-24,-22],[-35,-22]])
roundTrip(nir,'shed',[[6,1],[-17,2],[-20,6],[-24,6],[-24,2]])
roundTrip(hatheg,'south fold',[[0,24],[-20,24],[-23,21],[-33,21]])
roundTrip(hatheg,'north fold',[[6,-30.7],[21,-30.7],[25,-24],[37,-24]])
roundTrip(hatheg,'shed',[[0,9],[14,6],[20,3],[25,3],[25,-2]])
roundTrip(desert,'cleft',[[-413,-466],[-397,-438],[-400,-414],[-399,-383]])
walk('desert',road.slice(0,split+1))
const climb=road.slice(split)
const seconds=walk('ascent',climb)
assert.ok(seconds>=275 && seconds<=351)
for(const offset of [-1.8,1.8]) {
  walk('ascent '+offset,climb.map(([x,y,z],j)=>{
    const [a,,b]=climb[Math.max(0,j-1)],[u,,v]=climb[Math.min(j+1,climb.length-1)]
    const k=offset/Math.hypot(v-b,u-a)
    return [x+k*(v-b),y,z-k*(u-a)]
  }))
}
walk('descent',road.toReversed())
for(const [x,z] of [[15,0],[11,11],[0,15],[-11,11]])
  walk('carving',[localToFrame(mountain,[x,0,z]),localToFrame(mountain,[-x,0,-z])])
const hill=[...valley.slice(0,-1),...ascent].map(p=>localToFrame(lerion,p))
walk('Lerion',hill)
walk('Lerion return',hill.toReversed())
walk('springs',[...source,...source.slice(0,-1).reverse()].map(p=>localToFrame(lerion,p)))

// Supply the JSON from the 1440p journey to include every pass of each sampled frame.
if(process.argv[2]) {
  const {frames,traffic}=JSON.parse(readFileSync(process.argv[2],'utf8'))
  assert.ok(frames.length>=12)
  const failures:string[]=[]
  console.log('streaming',traffic)
  assert.ok(traffic.controlled && traffic.count>=frames.length)
  for(const [key,limit] of Object.entries({triangles:2_500_000,calls:800,bytes:uploadLimit,
    reflectionTriangles:150_000,reflectionCalls:120,peak:1_400_000_000,peakTargets:640_000_000})) {
    if(!(traffic[key]<=limit)) failures.push('streaming '+key+' '+traffic[key])
  }
  const appearances=new Map<string,boolean[]>()
  for(const {label,width,height,samples,triangles,calls,uploaded,memory,median,effects} of frames) {
    assert.deepEqual([width,height,samples],[2560,1440,4])
    appearances.set(label,[!!effects['cloud-ship'],!!effects.revel])
    if(!(triangles>0&&triangles<=2_500_000&&calls>0&&calls<=800&&uploaded<=uploadLimit))
      failures.push([label,triangles,'triangles',calls,'calls',uploaded,'bytes'].join(' '))
    assert.ok(memory.textures+memory.targets+memory.geometry<=1_400_000_000,label)
    if(!(median>0&&median<=9)) failures.push(label+' '+median.toFixed(3)+' ms')
  }
  assert.deepEqual(appearances.get('arriving'),[true,false])
  assert.deepEqual(appearances.get('dance'),[true,true])
  assert.deepEqual(appearances.get('clouds'),[false,false])
  assert.deepEqual(appearances.get('crescent'),[false,true])
  assert.deepEqual(failures,[])
  console.log(frames.length,'frames passed')
}
