import { readBinary } from '../../bake/binary.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { BufferAttribute, DoubleSide, Matrix4, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { frameToLocal, localToFrame } from '../../../src/core/coordinates.ts'
import type { AssetManifest } from '../../../src/core/assets.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { docks } from '../../../src/terrain/decks.ts'
import { geometryOf, step } from '../../../src/core/mesh.ts'
import { terrain,solids } from '../routes/slice.ts'
import { gangway } from '../../../src/vehicles/galley.ts'
import type { Atlas } from '../../../src/life/data.ts'
import { group } from '../../../src/life/motion.ts'
import { route } from '../../../src/routes/celephais-serannian/route.ts'
import { kinds,sizes } from '../../../src/vehicles/boats.ts'
import { turn } from '../../../src/travel/journey.ts'
import { Contact } from '../../../src/travel/collision.ts'
import { site } from '../../../src/regions/celephais/site.ts'
import { names } from '../../../src/regions/celephais/plan.ts'
import { berths, population, walkers } from '../../../src/regions/celephais/life.ts'

export const manifests:AssetManifest[]=names.map(id=>JSON.parse(readFileSync('build/assets/sites/'+id+'/manifest.json','utf8')))

export async function walk() {
  const {hull}=gangway('galley')
  const contact=new Contact(terrain,solids)
  const dock=docks.get('celephais')!
  const landing=(u:number,h:number)=>frameToLocal(site,dock.point(u,0,h))
  clearances()
  const anchors=site.anchors
  const courses:(Vec3|string)[][]=[
    [[0,23,-185]],
    ['market','harbour-steps'],
    ['market',[0,5,-6],landing(66,5),landing(54,1.15),landing(4.2,1.15)],
    ['market',[0,5,-6],[-110,5,-6],[-112,5,-6],[-112,5,59]],
    ['market',[10,23,-53],[60,23,-53],'temple-terrace','temple-entry','temple-exit',[60,47.15,-167]],
    [[0,23,-87],[0,23,-73.65],[-94,23,-73.65],[-94,35.46,-46.5],'seaward-wall'],
    ['market',[0,23,-74],[-105,23,-74],[-105,23,-86],'bridge-middle',[-381,23,-86]],
    [[0,44,-242],[-59,44,-242],'palace-garden-celephais',[-65,65,-300],[-65,68.72,-321]],
    [[0,44,-242],[8,44,-242],[8,65,-293],[134.5,65,-293],[134.5,65,-375],
      [153,65,-375],[153,87,-322.5],[146,87,-322.5],[146,87,-294]],
    ['market',[0,23,-74],[103,23,-74],[103,23,-82],[142,23,-82],[173,23,-82],[173,23,-74],[184,23,-74],[184,35,-104]],
    ['market',[0,23,-74],[94,23,-74],[94,35.46,-47.24],[21,35.46,-47.24]],
    ['market',[0,5,-6],[53,5,-6],[53,15.14,-32],[44,15.14,-32]],
    ['market',[0,5,-6],[-110,5,-6],[-110,23,-50]],
    ['market',[0,5,-6],[110,5,-6],[110,23,-50]],
    ['market',[0,5,-6],[112,5,-6],[112,5,60],[115,5,60],[115,7,121],'lighthouse'],
  ]
  const visited=new Set<string>()
  let steps=0
  function run(path:(Vec3|string)[]) {
    const pts=path.map(a=>{
      if(typeof a!=='string') return a
      visited.add(a)
      return anchors[a].position
    })
    const p=new Vector3(...localToFrame(site,pts[0])),v=new Vector3()
    const dt=1/60
    for(const point of pts.slice(1)) {
      const end=new Vector3(...localToFrame(site,point))
      let limit=Math.ceil(p.distanceTo(end)*39)+65
      for(;;) {
        const distance=Math.hypot(end.x-p.x,end.z-p.z)
        if(distance<.075 && Math.abs(p.y-end.y)<.16 && contact.grounded) break
        const speed=Math.min(2.9,distance/dt)/Math.max(distance,.001)
        v.set((end.x-p.x)*speed,v.y-9.81*dt,(end.z-p.z)*speed)
        const y=p.y
        contact.move('surface',p,v,dt,false)
        steps++
        if(--limit<=0 || p.y-y>.501 || v.y< -8)
          throw Error('Blocked or unsupported at '+frameToLocal(site,p.toArray()).map(x=>x.toFixed(2))+' toward '+point)
      }
    }
  }
  for(const path of courses) run(['bronze-gate-street',...path,...path.slice(0,-1).reverse(),'bronze-gate-street'])
  for(const loop of walkers) run([...loop,loop[0]])
  for(const [i,berth] of berths.entries()) {
    const [length,beam]=sizes[kinds[i]]
    const p=new Vector3(...localToFrame(site,berth))
    let yaw=site.yaw
    for (const goal of [[berth[0],0,80],[0,0,80],[0,0,220]] as const) {
      const end=new Vector3(...localToFrame(site,goal))
      const v=end.clone().sub(p)
      yaw=contact.sail(p,v,1,yaw,yaw+turn(Math.atan2(v.x,v.z)-yaw),{bow:length/2,stern:length/2,beam})
      end.y=terrain.water('surface',end.x,end.z)!.level
      assert.ok(p.distanceTo(end)<.01,'Blocked sailing from '+berth+' toward '+goal)
    }
  }
  const segment=route.segments[0]
  const keel=new Vector3(...dock.point(0))
  let heading=dock.yaw
  for(let i=0;i<segment.length;i+=2) {
    const {position:[x,,z],forward:[dx,,dz]}=segment.sample(i)
    const end=new Vector3(x,0,z)
    heading=contact.sail(keel,end.clone().sub(keel),1,heading,heading+turn(Math.atan2(-dx,-dz)-heading),hull)
    end.y=keel.y // the tide lifts the hull
    assert.ok(keel.distanceTo(end)<.01,'Serannian departure blocked at '+i)
  }
  // The summit of Aran is a peak of a thousand metres that the city looks up to. No street leads there.
  assert.deepEqual(Object.keys(anchors).filter(a=>!visited.has(a)),['aran-summit'])
  const {models}:Atlas=JSON.parse(readFileSync('build/assets/life/people.json','utf8'))
  const priests=population('celephais').filter(g=>g.kind==='priest').flatMap(g=>group(site,g,models.priest,'people'))
  assert.equal(priests.length,80,'missing priests in the city')
  for (const {body,move} of priests) {
    move(8*120-1)
    assert.equal(body.action,'stand')
    move(8*120+.25)
    assert.equal(body.action,'bow')
    assert.equal(body.seconds,.25)
  }
  console.log('Walked',steps,'ticks,',visited.size,'anchors,',walkers.length,'loops. Sailed from',berths.length,'berths.')
}

// Measure the rendered opening as well as walking the collision proxy.
function clearances() {
  const city=manifests[0], gardens=manifests.find(m=>m.id==='celephais-gardens')!
  for(const [region,name,x,y,z,d] of [
    [city,'bronze-gate',0,23,-168,8.5],[city,'street-arch',0,23,-83,2.5],
    [city,'temple',60,47.15,-136,5.2],[gardens,'rose-crystal-palace',-65,68.72,-33.33,1.2],
  ] as const) {
    const read=(path:string)=>readBinary('build/assets/sites/'+region.id+'/'+path)
    let clear=Infinity
    for(const m of region.meshes) {
      if(name==='temple'?m.position[0]!==60||m.position[2]!==-151:m.name!==name) continue
      for(const chunk of m.lods[0]) {
        const data=read(chunk.path)
        const g=geometryOf(chunk,data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength))
        const p=g.attributes.position
        const positions=new Float32Array(p.count*3)
        for(let i=0;i<positions.length;i++) positions[i]=p.array[i]*step+chunk.offset[i%3]
        g.setAttribute('position',new BufferAttribute(positions,3))
        const tree=new MeshBVH(g)
        for(const cell of m.cells!) {
          const buf=read(cell.path)
          const poses=new Float32Array(buf.buffer,buf.byteOffset,cell.count*16)
          for(let i=0;i<cell.count;i++) {
            const inv=new Matrix4().makeTranslation(...m.position).multiply(new Matrix4().fromArray(poses,i*16)).invert()
            for(const u of [-.31,0,.31]) for(let t=-d;t<=d;t+=.2) {
              const ray=new Ray(new Vector3(x+u,y+.04,z+t),new Vector3(0,1,0)).applyMatrix4(inv)
              const hit=tree.raycastFirst(ray,DoubleSide)
              if(hit) clear=Math.min(clear,hit.distance+.04)
            }
          }
        }
      }
    }
    console.log(name,clear.toFixed(2),'m clear')
    assert.ok(Number.isFinite(clear)&&clear>=2.2,name+' headroom')
  }
}
