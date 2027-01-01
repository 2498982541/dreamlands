import assert from 'node:assert/strict'
import { readdirSync,statSync } from 'node:fs'
import { unitLimit } from '../../../src/core/assets.ts'
import { frameToLocal,localToFrame } from '../../../src/core/coordinates.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { Controls } from '../../../src/travel/simulation.ts'
import { solids,start } from '../routes/slice.ts'
import { verifyLocation } from '../places/landmarks.ts'
import { courses } from './courses.ts'

const ids=process.argv.slice(2)
const failures:string[]=[]
for(const id of ids.length?ids:Object.keys(courses)) {
  const site=solids.find(s=>s.id===id)!
  const {manifest}=site
  const dir='build/assets/sites/'+id+'/'
  const bytes=readdirSync(dir).reduce((n,path)=>n+statSync(dir+path).size,0)
  let triangles=0
  for(const mesh of manifest.meshes) {
    const n=mesh.lods[0].reduce((sum,c)=>sum+c.triangles,0)
    triangles+=n*(mesh.cells?.reduce((sum,c)=>sum+c.count,0)??1)
    assert.ok(n<=150000,mesh.name)
    for(const chunk of Object.values(mesh.lods).flat()) assert.ok(chunk.bytes<=unitLimit,mesh.name)
  }
  const anchor=site.anchors[site.owns[id]]
  const pivot=manifest.meshes.find(m=>m.name===anchor.landmark)!
  assert.deepEqual(pivot.position,anchor.position)
  verifyLocation(id,site.frame,localToFrame(site,pivot.position))
  if(bytes>1500000 || triangles>90000) failures.push(id+' over budget')
  let steps=0
  function walk(path:Vec3[]) {
    const sim=start(localToFrame(site,path[0]))
    const controls=new Controls(), p=sim.position, v=sim.velocity
    const local=()=>frameToLocal(site,p.toArray()).map(n=>n.toFixed(2))
    for(let j=0;j<24;j++) sim.step(controls)
    for(const goal of path.slice(1)) {
      const [x,y,z]=localToFrame(site,goal)
      let ticks=100+Math.ceil(Math.hypot(x-p.x,y-p.y,z-p.z)*38)
      for(;;) {
        const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
        if(d<.16 && Math.abs(p.y-y)<.28 && sim.world.contact.grounded) break
        if(--ticks<0 || v.y< -8 || sim.dark) {
          failures.push(id+' blocked at '+local()+' toward '+goal)
          return
        }
        sim.yaw=Math.atan2(-dx,-dz)
        controls.forward=Math.min(1,d*2)
        sim.step(controls)
        steps++
      }
    }
  }
  for(const path of courses[id]) walk([...path,...path.slice(0,-1).reverse()])
  console.log(id,bytes,'bytes',triangles,'triangles',courses[id].length,'return walks',steps,'steps')
}
assert.deepEqual(failures,[])
