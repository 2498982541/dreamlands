import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs'
import packaging from '../../electron/package.json' with { type:'json' }

export const version = packaging.devDependencies.electron
export const folder = 'dist/windows/幻梦境'
export const app = folder+'/resources/app'

export function runtime() {
  const filename = 'electron-v'+version+'-win32-x64.zip'
  const cache = tmpdir()+'/electron'
  const zip = cache+'/'+filename
  const checksums = JSON.parse(readFileSync('electron/node_modules/electron/checksums.json','utf8'))
  mkdirSync(cache,{ recursive:true })
  const cached = existsSync(zip)
  if (!cached) execFileSync('curl',['-fLsS','-o',zip+'.part',
    'https://github.com/electron/electron/releases/download/v'+version+'/'+filename])
  const hash = createHash('sha256').update(readFileSync(cached ? zip : zip+'.part')).digest('hex')
  assert.equal(hash,checksums[filename],filename)
  if (!cached) renameSync(zip+'.part',zip)
  console.log(filename,hash)
  return zip
}
