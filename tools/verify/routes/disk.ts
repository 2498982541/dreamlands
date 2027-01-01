import { writeBinary } from '../../bake/binary.ts'
import { tmpdir } from 'node:os'
import { mkdtempSync, readFileSync, symlinkSync, unlinkSync } from 'node:fs'
import type { Page } from 'playwright-core'
import type { AssetManifest } from '../../../src/core/assets.ts'
import { random } from '../../../src/core/random.ts'

export async function disk(page: Page) {
  const scratch = mkdtempSync(tmpdir()+'/disk-')
  const pattern = '**/sites/_fixture/manifest.json'
  const manifest: AssetManifest = JSON.parse(readFileSync('build/assets/sites/_fixture/manifest.json','utf8'))
  // The synthetic orrery shares Mhor's XZ. Lift both renderer and colliders above its towers.
  manifest.origin = [manifest.origin[0],300,manifest.origin[2]]
  await page.route('**/src/regions/_fixture/site.ts*',async r => {
    const response = await r.fetch()
    await r.fulfill({ response,body:await response.text()+"\nsite.origin="+JSON.stringify(manifest.origin)+"\n" })
  },{ times:1 })
  // Keep 20 MB of disk traffic after compression.
  const noise = random('disk approach')
  for (let x=0; x<20; x++) {
    const path = 'water-'+x+'.bin'
    const data = new Uint32Array(250000)
    for (let i=0; i<data.length; i++) data[i] = noise()*2**32
    const bytes = data.byteLength
    writeBinary(scratch+'/'+path,data)
    manifest.textures.push({ path:'approach/'+path,name:'water',x,y:0,width:500,height:500,bytes })
  }
  await page.route(pattern,r => r.fulfill({ json:manifest }),{ times:1 })
  // Serve the 20 MB directly through Vite so both loads use the real disk path.
  const link = 'build/assets/sites/_fixture/approach'
  symlinkSync(scratch,link)
  return () => unlinkSync(link)
}
