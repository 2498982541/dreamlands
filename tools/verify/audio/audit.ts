import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { browserCheck } from '../browser.ts'
import sources from '../../../content/passages.json' with { type:'json' }
import type { Library } from '../../../src/audio/types.ts'
import type { production } from './production.ts'

export const library:Library=JSON.parse(readFileSync('build/assets/audio/manifest.json','utf8'))
const cues=JSON.parse(readFileSync('build/narration/cues.json','utf8'))
assert.deepEqual(library.passages.map(p=>p.id),sources.map(p=>p.id))
for(const [i,source] of sources.entries()) {
  const {audio,seconds,cues:times,...text}=library.passages[i]
  assert.deepEqual(text,source,'source mismatch '+source.id)
  assert.deepEqual(times,cues[source.id].cues,'cue mismatch '+source.id)
  assert.equal(audio,'narration/'+source.id+'.opus')
  assert.deepEqual(library.clips.find(c=>c.audio===audio)!.regions,[source.owner])
  assert.ok(times.at(-1)!<seconds)
}
await browserCheck(async(page,url)=>{
  await page.goto(url+'ui.html?audio')
  const result:Awaited<ReturnType<typeof production>>=await page.evaluate(async()=>{
    const path='/tools/verify/audio/production.ts'
    return (await import(path)).production()
  })
  console.log('Production mix',result)
  assert.ok(result.rms>.01&&result.error<.001,'speech output')
  for(const [i,value] of [-9,-17,-17].entries()) assert.ok(Math.abs(result.duck[i]-value)<.02,'music output')
  assert.ok(result.levels[0]>.01&&result.levels[1]>.01&&result.levels[2]===0,'nightfall')
})
