// How far each built place reaches: the circle holding nine tenths of the solid geometry of its own
// sites, never more than 900 m: the Sentinels' stones lie kilometres apart, and one has not entered
// among them out there. Places with a mapped footprint (woods, wastes, mountains) keep that and are left out.
// --write regenerates content/world/grounds.json after a site has grown or moved.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { localToFrame } from '../../../src/core/coordinates.ts'
import type { SiteDef } from '../../../src/core/site.ts'
import { landmarks, locations } from '../../../src/routes/places.ts'
import { footprints } from '../../../src/terrain/places.ts'
import towns from '../../../content/world/terraces.json' with { type: 'json' }
import { places } from '../world/fields.ts'
import type { solid } from '../world/solid.ts'

const path='content/world/grounds.json'
const terraces=new Map(Object.entries(towns.terraces))

export function grounds(sites:ReturnType<typeof solid>[],write=false) {
  const find=landmarks(sites as SiteDef[],{},places), table:Record<string,number>={}
  for(const {id,scene} of locations.values()) {
    const owner=sites.find(s=>s.id===id)
    if(!owner || !(id in owner.owns) || footprints[id] || owner.frame==='threshold') continue
    const [x,,z]=find(id), distances:number[]=[]
    for(const site of sites) {
      if(site!==owner && !(site.id.startsWith(id+'-') && site.scene===scene && !Object.keys(site.owns).length)) continue
      for(const {geometry} of site.colliders) {
        const v=geometry.attributes.position
        for(let i=0;i<v.count;i+=3) {
          const q=localToFrame(site,[v.getX(i),v.getY(i),v.getZ(i)])
          distances.push(Math.hypot(q[0]-x,q[2]-z))
        }
      }
    }
    distances.sort((a,b)=>a-b)
    table[id]=Math.round(Math.min(900,distances.length ?
      Math.max(distances[Math.floor(.9*(distances.length-1))],terraces.get(id)?.[2]??48) : owner.radius))
  }
  if(write) return writeFileSync(path,JSON.stringify(table,null,1)+'\n')
  const saved:Record<string,number>=JSON.parse(readFileSync(path,'utf8'))
  assert.deepEqual(Object.keys(saved),Object.keys(table),'grounds.json lists other places: run with --write')
  for(const [id,radius] of Object.entries(table))
    assert.ok(Math.abs(saved[id]-radius)<=radius*.1,id+' reaches '+radius+' m, not '+saved[id]+': run grounds.ts --write')
}
