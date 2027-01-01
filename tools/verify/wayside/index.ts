import assert from 'node:assert/strict'
import { readdirSync, statSync } from 'node:fs'
import { frameToLocal, localToFrame } from '../../../src/core/coordinates.ts'
import { unitLimit } from '../../../src/core/assets.ts'
import { lane } from '../../../src/regions/kuranes-manor/plan.ts'
import { Controls } from '../../../src/travel/simulation.ts'
import { solids, start, terrain } from '../routes/slice.ts'
import { offRoad, paths, type XY } from './paths.ts'

const village=(x:number):XY=>[x,lane(x)]
const manor:XY[][]=[
  [[-108,97],[-102,88],[-90,71],[-76,54],[-61,51],[-23,51],[0,51],[0,32],[0,22],[0,9],[0,1],[6,1],[8,2],[8,-2],[-8,-1]],
  [[-108,97],[-102,88],[-90,71],[-76,54],[-45,20],[-10,-18],[32,-64]],
  [[0,17],[10,17],[14,14],[14,-12],[-8,-12],[-13.94,-6.71],[-14,17],[0,17]],
  [[0,19],[2,9],[0,8],[0,0],[0,5],[0,9],[13.8,9],[14,-12],[20,-12],...[25,30,35,40,46,51,59,67,74,81,89,98].map(village),[103,-12],[103,-6],[101,-7]],
  [village(59),[59,0],[59,6],[59,11],[59,18.32],[61.32,18.32],[56.71,18.32]],
  [village(59),[59,0],[54,0],[53,4],[53,7],[53,12],[53,19],[53,23],[65,23],[65,8],[65,1],[59,0]],
  [[0,51],[0,36],[-3,36],[-4.19,32],[-4.19,27],[0,27]],
]
const failures:string[]=[]
const selected=process.argv.slice(2)
for(const site of solids.filter(s=>selected.length?selected.includes(s.id):s.id==='kuranes-manor'||s.id.startsWith('wayside-'))) {
  const {manifest,id}=site,dir='build/assets/sites/'+id+'/'
  const small=id!=='kuranes-manor'
  let trips=manor
  if(small) {
    const plan=paths(site)
    trips=plan.trips
    const [x,,z]=site.origin
    const gap=Math.min(...solids.filter(s=>s!==site&&s.frame==='surface'&&s.zone==='ground')
      .map(s=>Math.hypot(s.origin[0]-x,s.origin[2]-z)-site.radius-s.radius))
    if(gap<60)failures.push(id+' gap '+gap)
    const {distance,entry}=offRoad(site)
    if(distance<5||plan.inland&&(distance>40||entry>.1))failures.push(id+' road '+distance+' entry '+entry)
    if(!plan.inland){
      const [a,,b]=localToFrame(site,[0,0,-55])
      if(terrain.sample('surface',a,b).height>=0)failures.push(id+' does not face the sea')
    }
  }
  const size=readdirSync(dir).reduce((n,file)=>n+statSync(dir+file).size,0)
  let triangles=0,calls=0,steps=0
  for(const m of manifest.meshes) {
    const t=m.lods[0].reduce((n,c)=>n+c.triangles,0)
    if(t>60000)failures.push(id+' '+m.name+' '+t+' triangles')
    triangles+=t*(m.cells?.reduce((n,c)=>n+c.count,0)??1)
    calls+=m.lods[0].length*(m.cells?.length??1)
    for(const c of Object.values(m.lods).flat())assert.ok(c.bytes<=unitLimit,id+'/'+c.name)
  }
  for(const c of [...manifest.colliders,...manifest.textures])assert.ok(c.bytes<=unitLimit,c.path)
  assert.ok(manifest.silhouette.chunks.reduce((n,c)=>n+c.triangles,0)<=1500,id)
  if(small&&(triangles>60000||calls>25||size>1000000))failures.push(id+' over budget')
  for(const [i,path] of trips.entries()) {
    const world=([x,z]:XY)=>localToFrame(site,[x,0,z])
    const [a,,b]=world(path[0])
    const sim=start([a,terrain.sample('surface',a,b).height+.08,b]),p=sim.position,controls=new Controls()
    const contact=sim.world.contact
    p.y=contact.support('surface',p)+.015
    if(!contact.clear('surface',p))failures.push(id+' blocked entry '+i)
    for(let j=0;j<24;j++)sim.step(controls)
    outer:for(const goal of [...path,...path.slice(0,-1).reverse()]){
      const [x,,z]=world(goal)
      let limit=100+Math.ceil(Math.hypot(x-p.x,z-p.z)*35)
      for(;;) {
        const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
        if(d<.18&&contact.grounded)break
        if(--limit<0||sim.velocity.y< -9||sim.dark) {
          failures.push(id+' path '+i+' stuck at '+frameToLocal(site,p.toArray()).map(n=>n.toFixed(2))+' towards '+goal)
          break outer
        }
        sim.yaw=Math.atan2(-dx,-dz)
        controls.forward=Math.min(1,d*1.65)
        sim.step(controls)
        steps++
      }
    }
  }
  console.log(id,size,'bytes',triangles,'triangles',calls,'draws',trips.length,'return walks',steps,'steps')
}
assert.deepEqual(failures,[])
