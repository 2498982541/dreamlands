import { mkdirSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'

export function temporary(name:string) {
  const root=join(tmpdir(),'scratch',basename(process.cwd()))
  mkdirSync(root,{recursive:true})
  return mkdtempSync(join(root,name+'-'))
}
