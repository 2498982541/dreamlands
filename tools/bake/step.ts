import { createHash } from 'node:crypto'
import { globSync, readFileSync, statSync, unlinkSync, writeFileSync } from 'node:fs'

// Cache disk sizes separately from decoded sizes in the runtime manifests.
export function cached(name: string, key: string) {
  const file = 'build/' + name + '.json'
  if (!statSync(file, { throwIfNoEntry: false })) return false
  const cache: { key: string, files: Record<string, number> } = JSON.parse(readFileSync(file, 'utf8'))
  if (cache.key === key && Object.entries(cache.files).every(([path, n]) => statSync(path, { throwIfNoEntry: false })?.size === n))
    return true
  unlinkSync(file)
  return false
}

export function record(name: string, key: string, paths: string[]) {
  const files = Object.fromEntries(paths.map(path => [path, statSync(path).size]))
  writeFileSync('build/' + name + '.json', JSON.stringify({ key, files }))
}

export function step(name: string, globs: string[], build: () => string[]) {
  const hash = createHash('sha256').update(process.version)
  for (const path of globSync(globs).sort()) hash.update(path).update(readFileSync(path))
  const key = hash.digest('hex')
  if (cached(name,key)) return console.log(name, 'cached')
  record(name,key,build())
  console.log('Built', name)
}
