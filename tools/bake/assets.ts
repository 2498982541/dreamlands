import { heavy } from '../heavy.ts'
import { once } from 'node:events'
import { execFileSync, spawn } from 'node:child_process'
import { cpSync, globSync } from 'node:fs'
import { step } from './step.ts'
import { bakeMaterials } from './materials/index.ts'

const run = (script:string) => execFileSync(process.execPath,[script],{stdio:'inherit'})
using slot = await heavy()
await bakeMaterials(slot)
await slot.next()
cpSync('content/masters','build',{recursive:true,filter:path=>path!=='content/masters/materials'})
const world=once(spawn(process.execPath,['tools/world/index.ts'],{stdio:'inherit'}),'exit')
step('actors',[
  'pnpm-lock.yaml','build/models/*.glb','src/life/{bake,data}.ts','src/creatures/dreamer/{bake,data}.ts',
  'src/regions/sentinels/stone.ts','tools/bake/{mesh,binary}.ts','src/core/{assets,mesh}.ts',
],()=>{
  run('src/life/bake.ts')
  return globSync('build/assets/{life,dreamer}/*')
})
step('flora',['src/flora/{grow,kinds,sprays,forest-layout}.ts','src/flora/bake/*.ts','src/core/random.ts'],()=>{
  run('src/flora/bake/index.ts')
  return globSync('build/assets/flora/*')
})
run('tools/bake/audio/index.ts')
if ((await world)[0]!==0) throw Error('World bake failed')
