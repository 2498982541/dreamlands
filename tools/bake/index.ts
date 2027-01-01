import { heavy } from '../heavy.ts'
import { spare } from '../env.ts'
import { once } from 'node:events'
import { isMainThread, parentPort, Worker, workerData } from 'node:worker_threads'
import { yard } from '../../src/vehicles/bake.ts'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { compile } from './compiler.ts'
import { readSite, siteIds } from './sites.ts'

spare()
async function bakeSites(targets: string[]) {
  let count = 0
  for (const id of targets) {
    if (!siteIds.includes(id)) throw new Error('Unknown site ' + id)
    const { bake, inputs } = await import('../../src/regions/' + id + '/bake.ts')
    if (await compile(await readSite(id), bake, inputs)) {
      console.log('Baked', id)
      count++
    }
  }
  return count
}

if (isMainThread) {
  using slot = await heavy()
  await yard()
  const ids = process.argv.length>2 ? [...new Set(process.argv.slice(2))] : siteIds
  let count = 0
  for (let i=0; i<ids.length; i+=6) {
    await slot.next()
    const batch = ids.slice(i,i+6)
    const other = batch.length>1
      ? once(new Worker(new URL(import.meta.url),{workerData:batch.slice(0,batch.length/2)}),'message')
      : undefined
    count += await bakeSites(batch.slice(batch.length/2))
    if (other) count += (await other)[0]
  }
  console.log(count, 'rebuilt')
} else parentPort!.postMessage(await bakeSites(workerData))

// Programs need the sampler counts, never a site's geometry or texture payload.
const north='build/assets/sites/sentinels/manifest.json'
if (isMainThread && existsSync(north)) {
  const sheets=JSON.parse(readFileSync(north,'utf8')).textures.map((t:{name:string})=>t.name)
  writeFileSync('build/layouts.json',JSON.stringify({sheets}))
}
