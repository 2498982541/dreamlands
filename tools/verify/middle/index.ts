import assert from 'node:assert/strict'
import { readdirSync,statSync } from 'node:fs'
import { unitLimit } from '../../../src/core/assets.ts'
import { frameToLocal,localToFrame } from '../../../src/core/coordinates.ts'
import { Controls } from '../../../src/travel/simulation.ts'
import { solids,start } from '../routes/slice.ts'
import { verifyLocation } from '../places/landmarks.ts'
import { walks } from './walks.ts'
import { residents } from './residents.ts'

const ids=process.argv.slice(2)
const failures:string[]=[]
// Cloned actors share a single packed prototype outside the placement cells.
const copies:Record<string,number>={chrysalis:6,fronds:10,'ink-foot':8}
for(const id of ids.length?ids:Object.keys(walks)) {
  const site=solids.find(s=>s.id===id)!,{manifest}=site
  const dir='build/assets/sites/'+id+'/'
  const bytes=readdirSync(dir).reduce((n,path)=>n+statSync(dir+path).size,0)
  assert.ok(manifest.silhouette.chunks.reduce((n,c)=>n+c.triangles,0)<=1500,id)
  for(const item of [...manifest.colliders,...manifest.textures]) assert.ok(item.bytes<=unitLimit,item.path)
  let triangles=0
  for(const mesh of manifest.meshes) {
    const n=mesh.lods[0].reduce((sum,c)=>sum+c.triangles,0)
    triangles+=n*(mesh.cells?.reduce((sum,c)=>sum+c.count,0)??copies[mesh.name]??1)
    assert.ok(n<=60000,mesh.name)
    for(const chunk of Object.values(mesh.lods).flat()) assert.ok(chunk.bytes<=unitLimit,mesh.name)
  }
  const anchor=site.anchors[site.owns[id]]
  const pivot=manifest.meshes.find(m=>m.name===anchor.landmark)!
  assert.deepEqual(pivot.position,anchor.position)
  verifyLocation(id,site.frame,localToFrame(site,pivot.position))
  triangles+=await residents(site,start(site.origin).world.contact,failures)
  if(bytes>1500000 || triangles>90000) failures.push(id+' over budget')
  const grounds=site.views.filter(v=>v.name!=='overhead').map(({eye:[x,y,z],name})=>({name,at:[x,y-2,z] as const}))
  for(const {at,name} of [...grounds,...walks[id].map(([at],i)=>({name:'entry '+i,at}))]) {
    const {position:p,world:{contact}}=start(localToFrame(site,[...at]))
    const floor=contact.support(site.frame,p)
    const height=p.y-floor
    p.y=floor+.01
    if(Math.abs(height)>.1||!contact.clear(site.frame,p)) failures.push(id+' '+name+' support '+height)
  }
  let steps=0
  for(const path of walks[id]) {
    const sim=start(localToFrame(site,path[0]))
    const controls=new Controls(),p=sim.position
    for(let j=0;j<24;j++) sim.step(controls)
    const goals=[...path,...path.slice(0,-1).reverse()]
    for(const goal of goals) {
      const [x,y,z]=localToFrame(site,goal)
      let ticks=120+Math.ceil(Math.hypot(x-p.x,y-p.y,z-p.z)*35)
      for(;;) {
        const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
        if(d<.16 && Math.abs(p.y-y)<.27 && sim.world.contact.grounded) break
        if(--ticks<0 || sim.velocity.y< -8 || sim.dark) {
          const at=frameToLocal(site,p.toArray()).map(n=>+n.toFixed(2))
          failures.push(id+' stuck at '+at+' towards '+goal.map(n=>+n.toFixed(2)))
          break
        }
        sim.yaw=Math.atan2(-dx,-dz)
        controls.forward=Math.min(1,d*2)
        sim.step(controls)
        steps++
      }
      if(ticks<0||sim.velocity.y< -8||sim.dark) break
    }
  }
  console.log(id,bytes,'bytes',triangles,'triangles',walks[id].length,'return walks',steps,'steps')
}
assert.deepEqual(failures,[])
