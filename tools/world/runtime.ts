import { readBinary } from '../bake/binary.ts'
import { readSite, siteIds } from '../bake/sites.ts'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import catalog from '../../docs/world/locations.json' with { type:'json' }
import { grids, kinds, pageBytes, pageKey, pageSize, sampler, type Atlas, type Base } from '../../src/terrain/field.ts'
import { hasObject } from '../../src/terrain/proxies.ts'
import { freshwater, waterQuery } from '../../src/terrain/water.ts'
import { reefKey } from '../../src/terrain/reefs.ts'

const cells = grids.surface.width * grids.surface.height / 16
export const fields = new Map(Object.entries(grids).map(([id,g]) => [id,g.width*g.height*4]))
fields.set('regions',cells*4)
fields.set('nightfall',cells)

const atlasAt = (dir:string):Atlas => JSON.parse(readFileSync(dir+'/atlas.json','utf8'))

export async function worldSites() {
  const sites = await Promise.all(siteIds.filter(id => !id.startsWith('_')).map(readSite))
  const owned = new Set(sites.flatMap(s => Object.keys(s.owns)))
  const proxies = catalog.locations.map(p => p.id).filter(id => !owned.has(id) && hasObject(id))
  return { sites, proxies }
}

export function runtimeWorld(dir:string, {sites,proxies}:Awaited<ReturnType<typeof worldSites>>) {
  const atlas = atlasAt(dir)
  const files = new Map<string,number | undefined>([['atlas.json',undefined],['terrain.json',undefined],['reefs.json',undefined]])
  for (const [id,size] of fields) files.set(id+'.bin',size)
  assert.deepEqual(atlas.kinds.slice(0,kinds.length),kinds)
  assert.ok(atlas.kinds.length<=16 && atlas.owners.length<=256)
  assert.equal(new Set(atlas.owners).size,atlas.owners.length)
  for (const id of atlas.owners) assert.ok(sites.some(site => site.id===id),id)
  const keys = new Set<string>()
  for (const [n,{frame,i,j}] of atlas.tiles.entries()) {
    assert.ok(Object.hasOwn(grids,frame) && Number.isInteger(i) && Number.isInteger(j))
    keys.add(pageKey(frame,i,j))
    files.set('page-'+n+'.bin',pageBytes)
  }
  assert.equal(keys.size,atlas.tiles.length)
  const { objects } = JSON.parse(readFileSync(dir+'/terrain.json','utf8'))
  assert.deepEqual(Object.keys(objects),proxies)
  let floats = 0
  for (const id of proxies) {
    const [offset,length] = objects[id]
    assert.equal(offset,floats,id)
    assert.ok(Number.isInteger(length) && length>0 && length%9===0 && length<=1500*9,id)
    floats += 2*length
  }
  files.set('objects.bin',floats*4)
  return files
}

export function bakedTerrain(dir:string, loaded:string[]=[]) {
  const binary = (id:string):Uint8Array => readBinary(dir+'/'+id+'.bin')
  const base = Object.fromEntries(Object.keys(grids).map(id => [id,binary(id)])) as Base
  const { tiles,kinds,owners } = atlasAt(dir)
  const active=new Uint32Array(8)
  for(const id of loaded) {
    const i=owners.indexOf(id)
    assert.ok(i>=0,id)
    active[i>>5]|=1<<(i&31)
  }
  const index = new Map(tiles.map(({frame,i,j},n) => [pageKey(frame,i,j),n]))
  const sample = sampler(base,binary('nightfall'),tiles.length ? {
    data:Buffer.concat(tiles.map((_,n) => binary('page-'+n))), kinds, active,
    at(frame,x,z) {
      const i = Math.floor(x/pageSize), j = Math.floor(z/pageSize)
      const n = index.get(pageKey(frame,i,j))
      return n===undefined ? -1 : n*pageBytes+4*(x-i*pageSize+(z-j*pageSize)*pageSize)
    },
  } : undefined)
  // The reefs are gathered from finished places, which are themselves built on this ground.
  let reefs:Set<number> | undefined
  function reef(x:number,z:number) {
    reefs??=new Set<number>(JSON.parse(readFileSync(dir+'/reefs.json','utf8')))
    return reefs.has(reefKey(x,z))
  }
  return { sample,reef,...waterQuery(sample,freshwater(),binary('regions'),{value:0}) }
}
