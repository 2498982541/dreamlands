import { createHash } from 'node:crypto'
import { readBinary, writeBinary } from '../bake/binary.ts'
import { step } from '../bake/step.ts'
import { spare } from '../env.ts'
import { globSync, unlinkSync, mkdirSync, writeFileSync } from 'node:fs'
import { fronts } from '../../src/terrain/fronts.ts'
import { landmarks } from '../../src/terrain/places.ts'
import { sampler, pageBytes, type Land } from '../../src/terrain/field.ts'
import { fields, worldSites } from './runtime.ts'
import { minor } from './frames.ts'
import { patches } from './patches.ts'
import { preview } from './preview.ts'
import { surface } from './surface.ts'

const out = 'build/assets/world', raw = 'build/world-raw'
spare()
mkdirSync(raw, { recursive:true })
mkdirSync(out, { recursive: true })
mkdirSync('build/shots/world', { recursive: true })
console.time('world')

step('world-base', ['pnpm-lock.yaml', 'src/core/{coordinates,random}.ts', 'src/terrain/{field,lines,crest}.ts',
  'docs/world/locations.json', 'tools/world/{erosion,finish,frames,grid,preview,relief,rim,surface,water}.ts', 'tools/bake/binary.ts', 'content/world/*.json'], () => {
    const data = surface(raw)
    preview(data,raw)
    const frames = ['moon', 'underworld', 'sunset'] as const
    for (const frame of frames) writeBinary(raw + '/' + frame + '.bin', minor(frame))
    return [...fields.keys()].map(name => raw + '/' + name + '.bin')
      .concat('build/shots/world/relief.png', 'build/world-drainage.bin', 'build/world-coast.bin')
  })
const { sites } = await worldSites()
step('world-composition', ['build/world-base.json', 'tools/world/patches.ts', 'src/terrain/{fronts,grain,places}.ts', 'src/regions/*/{site,plan,track,range}.ts', 'src/kits/**/*.ts'], () => {
  const base = Object.fromEntries(['surface', 'moon', 'underworld', 'sunset'].map(id =>
    [id, new Uint8Array(readBinary(raw + '/' + id + '.bin'))])) as Record<Land, Uint8Array>
  const { atlas, data } = patches(base, sites)
  const files = [out + '/atlas.json', 'build/world-patches.json']
  const json = JSON.stringify(atlas)
  writeFileSync(files[0], json)
  // A change to a view or anchor must not invalidate sites that only sample the land.
  const hash = createHash('sha256').update(json).update(data)
  for (const path of globSync(out+'/{page-*,patches}.bin')) unlinkSync(path)
  for (const n of atlas.tiles.keys()) {
    const path=out+'/page-'+n+'.bin'
    writeBinary(path,data.subarray(n*pageBytes,(n+1)*pageBytes))
    files.push(path)
  }
  const nightfall = readBinary(raw + '/nightfall.bin')
  const regions = readBinary(raw + '/regions.bin')
  fronts(regions,base.surface,landmarks({ sample:sampler(base,nightfall) }))
  for (const [name,bytes] of Object.entries({ ...base, regions, nightfall })) {
    const path = out + '/' + name + '.bin'
    hash.update(bytes)
    writeBinary(path,bytes)
    files.push(path)
  }
  writeFileSync(files[1],JSON.stringify({key:hash.digest('hex')}))
  return files
})
console.timeEnd('world')
