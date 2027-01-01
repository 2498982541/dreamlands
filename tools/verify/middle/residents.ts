import { readFileSync } from 'node:fs'
import { Vector3 } from 'three'
import { frameToLocal } from '../../../src/core/coordinates.ts'
import { families,type Atlas,type Family,type Group } from '../../../src/life/data.ts'
import { group } from '../../../src/life/motion.ts'
import type { SiteDef } from '../../../src/core/site.ts'
import type { Contact } from '../../../src/travel/collision.ts'

const models=new Map<Family,Atlas>()
export async function residents(site:SiteDef,contact:Contact,failures:string[]) {
  const {attach}=await import('../../../src/regions/'+site.id+'/runtime.ts')
  let triangles=0
  for(const data of attach.groups as Group[]) {
    const {kind}=data
    const family=(Object.keys(families) as Family[]).find(k=>(families[k] as readonly string[]).includes(kind))!
    if(!models.has(family)) models.set(family,JSON.parse(readFileSync('build/assets/life/'+family+'.json','utf8')))
    const model=models.get(family)!.models[kind]
    for(const {body,move,still} of group(site,data,model,family)) {
      triangles+=model.levels[0].count/3
      if(family==='gull') continue
      const p=new Vector3()
      // The actor follows a closed spline. Corners can graze lintels even with clear control points.
      for(let t=0;t<(still?.1:120);t+=.25) {
        move(t)
        p.set(body.x,body.y,body.z)
        const floor=contact.support(site.frame,p)
        const delta=body.y-floor
        p.y=floor+.01
        if(Math.abs(delta)>.13||!contact.clear(site.frame,p)) {
          const here=frameToLocal(site,p.toArray()).map(n=>+n.toFixed(2))
          failures.push(site.id+' '+kind+' at '+here+' offset '+delta.toFixed(2))
          break
        }
      }
    }
  }
  return triangles
}
