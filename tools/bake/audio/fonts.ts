import { createRequire } from 'node:module'
import { copyFileSync, globSync, readFileSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const modules = 'node_modules'
const subset = createRequire(import.meta.url)('subset-font')
export const fonts = [
  ['book', 'eb-garamond', 'latin'],
  ['song', 'noto-serif-sc', 'chinese-simplified'],
  // Google's common simplified set omits 粝, present in Hlanith.
  ['extra', 'noto-serif-sc', '47'],
]
// The interface also writes Chinese in its own sources: the manual, the hints, the chart.
const words = [...globSync(['content/{ui,story}/*.json','src/{ui,story}/*.ts']).sort(), 'docs/world/locations.json', 'src/app/benchmark.ts']
export const fontInputs = [...words, ...fonts.flatMap(([,name, range]) => [file(name,range), licence(name)])]

function file(name: string, range: string) {
  return modules + '/@fontsource/' + name + '/files/' + name + '-' + range + (name==='noto-serif-sc'?'-700':'-500') + '-normal.woff2'
}
function licence(name: string) { return modules + '/@fontsource/' + name + '/LICENSE' }

export async function bakeFonts(out: string) {
  const text = ['content/passages.json', ...words].map(path => readFileSync(path,'utf8')).join('')
  const chars = new Set(('0123456789%+− ×…' + text).replaceAll('\n',''))
  for (const [id,name,range] of fonts) {
    const source = file(name,range)
    const glyphs = new Set<string>()
    const charset = execFileSync('fc-query', ['--format','%{charset}',source], {encoding:'utf8'})
    for (const r of charset.split(' ')) {
      const [a,b=a] = r.split('-').map(x => parseInt(x,16))
      for (let i=a; i<=b; i++) if (chars.delete(String.fromCodePoint(i))) glyphs.add(String.fromCodePoint(i))
    }
    const buffer = await subset(readFileSync(source), [...glyphs].join(''), {targetFormat:'woff2'})
    writeFileSync(out + '/' + id + '.woff2', buffer)
    copyFileSync(licence(name),out + '/' + name + '-OFL.txt')
    console.log(name, glyphs.size, 'glyphs', buffer.length, 'bytes')
  }
  if (chars.size) throw Error('Missing glyphs ' + [...chars].join(''))
}
