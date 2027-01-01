import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { temporary } from '../scratch.ts'
import { cpSync,readFileSync,symlinkSync,writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Library } from '../../../src/audio/types.ts'

const cwd=temporary('audio')
for(const path of ['package.json','vite.config.ts','ui.html','src','tools/verify/ui','tools/verify/audio','docs/world/locations.json','content/ui','content/coverage.json',
  'tools/heavy.ts','tools/heavy.sh','tools/verify/browser.ts','tools/verify/server.ts','content/passages.json','build/narration/cues.json','build/assets/audio'])
  cpSync(path,cwd+'/'+path,{recursive:true})
symlinkSync(resolve('node_modules'),cwd+'/node_modules')
const manifest='build/assets/audio/manifest.json',mix='src/audio/mix.ts'
function reject(expected:string) {
  const run=spawnSync(process.execPath,['tools/verify/audio/audit.ts'],{cwd,encoding:'utf8'})
  const log=run.stdout+run.stderr
  writeFileSync(cwd+'/'+expected+'.log',log)
  assert.ok(run.status!==0&&log.includes('AssertionError')&&log.includes(expected),log)
  console.log('Rejected',expected)
}
for(const change of ['source','cue']) {
  const data:Library=JSON.parse(readFileSync(manifest,'utf8'))
  const p=data.passages[0]
  if(change==='source') p.lines[1].zh=p.lines[1].en
  else data.passages[0].cues=[p.cues[0],13]
  writeFileSync(cwd+'/'+manifest,JSON.stringify(data))
  reject(change+' mismatch')
}
cpSync(manifest,cwd+'/'+manifest)
for(const [before,after,expected] of [['voice.connect(speech)','','speech output'],
  ["gain.connect(name==='black_ports'&&stem==='rhythm'?oars:parts[stem])",'gain.connect(music)','music output']]) {
  const source=readFileSync(mix,'utf8')
  assert.ok(source.includes(before))
  writeFileSync(cwd+'/'+mix,source.replace(before,after))
  reject(expected)
}
console.log(cwd)
