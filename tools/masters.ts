// The sounds, castings and photographs the bake starts from and the concept pictures are too large for git.
// They lie in one archive beside the releases.
// pnpm masters                fetches what is missing or differs from content/masters.json
// pnpm masters pack <folder>  after changing masters: writes the archive and content/masters.json
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, globSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

interface Masters { url: string; archive: { name: string; bytes: number; sha256: string }; files: Record<string, string> }
const list = 'content/masters.json', places = ['content/masters/**/*', 'concept/**/*.png']
const hash = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex')
const [command, out] = process.argv.slice(2)

if (command === 'pack') {
  const files = Object.fromEntries(globSync(places).filter(path => statSync(path).isFile()).sort().map(path => [path, hash(path)]))
  const { url }: Masters = JSON.parse(readFileSync(list, 'utf8'))
  const name = `masters-${createHash('sha256').update(JSON.stringify(files)).digest('hex').slice(0, 8)}.tar`
  const path = join(out, name)
  execFileSync('tar', ['--sort=name', '--mtime=@0', '--owner=0', '--group=0', '--numeric-owner', '-cf', path, '--files-from=-'],
    { input: Object.keys(files).join('\n') })
  writeFileSync(list, JSON.stringify({ url, archive: { name, bytes: statSync(path).size, sha256: hash(path) }, files }, null, 1) + '\n')
  console.log(path, Object.keys(files).length, 'files')
} else {
  const { url, archive, files }: Masters = JSON.parse(readFileSync(list, 'utf8'))
  const wrong = () => Object.entries(files).filter(([path, sha256]) => !existsSync(path) || hash(path) !== sha256).map(([path]) => path)
  if (wrong().length) {
    const path = 'build/' + archive.name
    mkdirSync('build', { recursive: true })
    if (!existsSync(path) || hash(path) !== archive.sha256) {
      execFileSync('curl', ['-fL', '--progress-bar', '--retry', '5', '-C', '-', '-o', path + '.part', url + archive.name], { stdio: 'inherit' })
      if (hash(path + '.part') !== archive.sha256) throw Error('The archive is damaged: delete ' + path + '.part and try again')
      renameSync(path + '.part', path)
    }
    execFileSync('tar', ['-xf', path])
    rmSync(path)
    if (wrong().length) throw Error('Differs from the list: ' + wrong().join(', '))
  }
  console.log(Object.keys(files).length, 'masters in place')
}
