import { Vector3 } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { load } from '../../life/animation.ts'
import type { Group } from '../../life/data.ts'
import { group, write } from '../../life/motion.ts'
import { street } from './plan.ts'

export const groups:Group[]=[]
for(const [x,z,count] of [[-5,3,4],[8,9,3],[-4,-17,2],[4,-23,4],[-19,25,2],[20,-16,2],
  [-48,-40,3],[34,-61,2],[-36,30,2],[3,66,2],[-2,84,3],[53,40,2]]) {
  groups.push({kind:'priest',action:'talk',path:[[x,street,z]],count})
}
const routes=[
  [[-2,-29],[-3,-7],[-2,19],[-2,63],[-2,71],[2,71],[2,63],[2,20],[2,-7],[2,-29]],
  [[-29,-29],[-28,1],[-30,30],[-23,33],[-19,27],[-19,-17],[-20,-30]],
  [[39,-3],[21,-2],[4,-3],[-10,-2],[-31,-3],[-50,-2],[-52,1],[-39,2],[-17,2],[10,2],[40,2]],
  [[45,38],[30,38],[19,38],[9,38],[8,42],[21,42],[43,42],[54,41],[55,38]],
  [[31,-79],[32,-49],[33,-11],[32,10],[30,77],[33,92],[34,76],[34,-14],[34,-79]],
]
for(const [i,points] of routes.entries()) {
  groups.push({kind:i%2?'merchant':'priest',action:'walk',count:4+i,path:points.map(([x,z])=>[x,street,z])})
}

export async function voices(rt:SiteRuntime) {
  const {site,root}=rt
  const cast=await load(rt.gpu,site,'people',64)
  const groupsHere=groups.flatMap(g=>group(site,g,cast.models[g.kind],'people'))
  for(const {mesh} of cast.levels) root.add(mesh)
  const eye=new Vector3()
  // The only faces that follow the traveller in Lomar are carved in stone.
  const absent=new Vector3(0,0,0)
  return {
    update(t:number,ice:boolean) {
      eye.set(...site.origin).sub(root.parent!.position)
      for(const {geometry} of cast.levels) {
        geometry.instanceCount=0
        geometry.setDrawRange(0,0)
      }
      if(!ice && root.parent!.position.lengthSq()<260**2) {
        for(const a of groupsHere) {
          a.move(t*.44)
          const b=a.body
          const range=Math.hypot(b.x-eye.x,b.y-eye.y,b.z-eye.z)
          if(range>126) continue
          const level=range<10?0:range<25?1:range<48?2:3
          const {geometry,poses}=cast.levels[level]
          b.tint=1.92
          write(b,poses,16*geometry.instanceCount++,level,site.origin,absent)
          geometry.drawRange.count=Math.max(geometry.drawRange.count,b.model.levels[level].count)
        }
      }
      for(const {geometry,mesh} of cast.levels) mesh.visible=geometry.instanceCount>0
    },
    dispose:cast.dispose,
  }
}
