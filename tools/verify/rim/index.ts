import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { unitLimit } from '../../../src/core/assets.ts'
import { localToFrame, frameToLocal } from '../../../src/core/coordinates.ts'
import type { Vec3 } from '../../../src/core/frames.ts'
import { pageSize, type Atlas } from '../../../src/terrain/field.ts'
import { Controls } from '../../../src/travel/simulation.ts'
import { solids, start } from '../routes/slice.ts'
import { verifyLocation } from '../places/landmarks.ts'
import { courses } from './courses.ts'

const failures:string[]=[]
const ids=process.argv.slice(2)
const {tiles}:Atlas=JSON.parse(readFileSync('build/assets/world/atlas.json','utf8'))
for(const id of ids.length?ids:Object.keys(courses)) {
  const site=solids.find(s=>s.id===id)!
  const {manifest}=site
  const path='build/assets/sites/'+id+'/'
  const model=readdirSync(path).reduce((n,f)=>n+statSync(path+f).size,0)
  // Charge each place for every terrain page in its patch, even where neighbours share a page.
  const [l,t,r,b]=site.terrain!.bounds
  const corners=[[l,t],[l,b],[r,t],[r,b]].map(([x,z])=>localToFrame(site,[x,0,z]))
  const ix=corners.map(p=>Math.floor(p[0]/pageSize)),iz=corners.map(p=>Math.floor(p[2]/pageSize))
  const bytes=tiles.reduce((n,{frame,i,j},k)=>frame===site.frame && i>=Math.min(...ix) && i<=Math.max(...ix) &&
    j>=Math.min(...iz) && j<=Math.max(...iz)?n+statSync('build/assets/world/page-'+k+'.bin').size:n,model)
  let triangles=0
  for(const mesh of manifest.meshes) {
    const unique=mesh.lods[0].reduce((n,c)=>n+c.triangles,0)
    assert.ok(unique<=60000,mesh.name)
    triangles+=unique*(mesh.cells?.reduce((n,c)=>n+c.count,0)??1)
    for(const chunk of Object.values(mesh.lods).flat()) assert.ok(chunk.bytes<=unitLimit,mesh.name)
  }
  const anchor=site.anchors[site.owns[id]]
  const pivot=manifest.meshes.find(m=>m.name===anchor.landmark)!
  assert.deepEqual(pivot.position,anchor.position)
  verifyLocation(id,site.frame,localToFrame(site,anchor.position))
  if(bytes>1_500_000 || triangles>90_000) failures.push(id+' over budget')
  let steps=0
  function traverse(points:Vec3[]) {
    const input=new Controls(),sim=start(localToFrame(site,points[0])),p=sim.position
    for(let i=0;i<24;i++) sim.step(input)
    for(const next of [...points.slice(1),...points.slice(0,-1).reverse()]) {
      const [x,y,z]=localToFrame(site,next)
      const deadline=steps+120+Math.ceil(34*Math.hypot(x-p.x,y-p.y,z-p.z))
      for(;;) {
        const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz)
        if(d<.16 && Math.abs(y-p.y)<.26 && sim.world.contact.grounded) break
        if(steps>deadline || sim.dark || sim.velocity.y< -8) {
          failures.push(id+' blocked '+frameToLocal(site,p.toArray()).map(n=>n.toFixed(2))+' toward '+next)
          return
        }
        input.forward=Math.min(1,2*d)
        sim.yaw=Math.atan2(-dx,-dz)
        sim.step(input)
        steps++
      }
    }
  }
  for(const path of courses[id]) traverse(path)
  console.log(id,bytes,'bytes',triangles,'triangles',courses[id].length,'round trips',steps,'ticks')
}
assert.deepEqual(failures,[])
