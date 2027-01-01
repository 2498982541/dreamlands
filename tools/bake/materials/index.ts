import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { globSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import catalogue from '../../../content/materials.json' with { type:'json' }
import { unitLimit } from '../../../src/core/assets.ts'
import { arrayUnits, fallbackSide, materialSide, names, type MaterialName } from '../../../src/render/material-layout.ts'
import type { heavy } from '../../heavy.ts'
import { writeBinary } from '../binary.ts'
import { cached, record } from '../step.ts'
import { grade } from './grade.ts'
import { mipmaps } from './mips.ts'

const out='build/assets/materials/'
const encoder=join(tmpdir(),'bc7-materials')
const hash=(bytes:Buffer)=>createHash('sha256').update(bytes).digest('hex')
const sources=catalogue.sources
const version=createHash('sha256').update(process.version)
for (const path of [...globSync('tools/bake/materials/*').sort(),'src/render/material-layout.ts','src/core/random.ts'])
  version.update(readFileSync(path))

function verify() {
  for (const [id,{files}] of Object.entries(sources)) for (const [map,{sha256}] of Object.entries(files)) {
    const path='content/masters/materials/'+id+'/'+map+'.jpg'
    if (hash(readFileSync(path))!==sha256) throw Error('Material source changed: '+path)
  }
}

function units(name:MaterialName,bc7:boolean) {
  const {top,tail}=arrayUnits(name,bc7)
  return [...top,tail]
}

function bake(name:MaterialName) {
  const {colour,relief}=grade(name)
  const levels=mipmaps(colour,relief)
  const blocks=execFileSync(encoder,[String(materialSide)],{
    input:Buffer.concat(levels.flat()),maxBuffer:materialSide**2*3,
  })
  let offset=0
  const bc7=levels.map(maps=>maps.map(mip=>{
    const n=Math.max(16,mip.length/4)
    offset+=n
    return blocks.subarray(offset-n,offset)
  }))
  const rgba=levels.map(maps=>maps.slice(Math.log2(materialSide/fallbackSide)))
  for (const packed of [true,false]) {
    const planes=packed ? bc7 : rgba
    for (const {path,parts,bytes} of units(name,packed)) {
      const data=Buffer.concat(parts.map(({map,level,y,bytes})=>{
        const start=y ? bytes : 0
        return planes[map][level].subarray(start,start+bytes)
      }))
      if (bytes>unitLimit || bytes!==data.length) throw Error('Bad material slice '+path)
      writeBinary(out+path,data)
    }
  }
}

export async function bakeMaterials(slot:Awaited<ReturnType<typeof heavy>>) {
  mkdirSync(out+'bc7',{recursive:true})
  mkdirSync(out+'rgba',{recursive:true})
  verify()
  let built=0
  const manifest=[]
  for (const name of names) {
    const files=[...units(name,true),...units(name,false)].map(({path,bytes})=>({path,bytes}))
    manifest.push(...files)
    const recipe=catalogue.materials[name]
    const key=version.copy().update(name).update(JSON.stringify(recipe))
      .update(JSON.stringify(recipe.sources.map(id=>sources[id as keyof typeof sources]))).digest('hex')
    const cache='material-'+name
    if (cached(cache,key)) continue
    await slot.next()
    if (!built) execFileSync('g++',['-std=c++17','-O3','tools/bake/materials/bc7.cpp','-o',encoder])
    const start=Date.now()
    bake(name)
    record(cache,key,files.map(({path})=>out+path))
    console.log('Built',name,(Date.now()-start)/1000,'s')
    built++
  }
  writeFileSync(out+'manifest.json',JSON.stringify(manifest))
  console.log(names.length,'materials,',built,'rebuilt')
}
