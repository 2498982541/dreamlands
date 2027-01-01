import { heavy } from '../heavy.ts'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import {
  copyFileSync, cpSync, renameSync, mkdirSync, readFileSync, readdirSync, statSync, rmSync, writeFileSync,
} from 'node:fs'
import { build } from 'vite'
import { folderBytes } from '../../electron/report.ts'
import { runtimeWorld, worldSites } from '../world/runtime.ts'
import { app, folder, runtime } from './runtime.ts'

const zip = runtime()
const web = 'build/web'
const world = await worldSites()
const sites = world.sites.map(s => s.id)
execFileSync('pnpm',['bake',...sites],{ stdio:'inherit' })
using _slot = await heavy()
// The simulation reads the baked deck colliders when it loads.
const { flight } = await import('./flight.ts')
writeFileSync('build/assets/flight.json',JSON.stringify(flight('build/assets/world')))
await build({
  build:{ outDir:web,copyPublicDir:false,manifest:'manifest.json' },
  plugins:[{
    name:'release',enforce:'pre',
    transform(code,id) {
      if (id.endsWith('/src/stream/registry.ts'))
        return code.replace(/'(\.\.\/regions\/\*\/\w+\.ts)'/g,"['$1','!../regions/_*/**']")
      // What a site quotes to be checked by is read by the bake alone, and no reference text ships.
      if (/\/src\/regions\/[^/]+\/\w+\.ts$/.test(id))
        return code.replace(/\btext\s*:\s*'(?:[^'\\\n]|\\.)*'/g,"text:''")
      if (id.endsWith('/src/main.ts'))
        return code.replace("'_fixture'","''").replaceAll("params.get('fixture')","null")
    },
    transformIndexHtml() {
      return [
        { tag:'link',attrs:{ rel:'icon',href:'/sentinels.svg' } },
        { tag:'style',children:`
          #dream[data-page=title] header svg {display:none}
          #dream[data-page=title] header::before {content:'';width:11vh;height:11vh;background:url(/sentinels.svg) center/contain no-repeat}
          #dream[data-page=title]:lang(zh) #menu h1 {color:transparent;text-shadow:none;width:min(50vh,80vw);aspect-ratio:424/104;overflow:hidden;background:url(/title.svg) center/contain no-repeat;filter:drop-shadow(0 2px 5px #060c12)}
        ` },
      ]
    },
  }],
})
renameSync(web+'/manifest.json','build/vite-manifest.json')
for (const name of ['sentinels.svg','title.svg']) copyFileSync('tools/package/'+name,web+'/'+name)
function baked(name: string) {
  cpSync('build/assets/'+name,web+'/'+name,{
    recursive:true,
    filter:path => statSync(path).isDirectory() || /\.(bin|json|opus|woff2)$|-(OFL|LICENSE)\.txt$/.test(path),
  })
}
copyFileSync('build/assets/flight.json',web+'/flight.json')
mkdirSync(web+'/world')
for (const name of runtimeWorld('build/assets/world',world).keys())
  copyFileSync('build/assets/world/'+name,web+'/world/'+name)
for (const name of readdirSync('build/assets')) {
  if (name==='world' || name==='sites' || name.startsWith('_')) continue
  if (statSync('build/assets/'+name).isDirectory()) baked(name)
}
// The bake's input paths describe the source checkout, never the runtime tree.
const audio = web+'/audio/manifest.json'
const library = JSON.parse(readFileSync(audio,'utf8'))
for (const clip of library.clips) clip.origin = clip.origin.replace(/ · content\/[^ ]+/,'')
writeFileSync(audio,JSON.stringify(library))
for (const id of sites) {
  baked('sites/'+id)
  const file = web+'/sites/'+id+'/manifest.json'
  const data = JSON.parse(readFileSync(file,'utf8'))
  data.dependencies = []
  writeFileSync(file,JSON.stringify(data))
}
rmSync(folder,{ recursive:true,force:true })
mkdirSync(app,{ recursive:true })
execFileSync('unzip',['-q',zip,'-x','resources/default_app.asar','-d',folder])
execFileSync('node',['electron/executable.ts'],{ stdio:'inherit' })
writeFileSync(app+'/package.json',JSON.stringify({ name:'dreamlands',version:'1.0.0',type:'module',main:'main.js' }))
for (const name of ['main','preload','static','report','adapters'])
  copyFileSync('build/shell/'+name+'.js',app+'/'+name+(name==='preload'?'.cjs':'.js'))
cpSync(web,app+'/web',{ recursive:true })
for (const name of ['three','three-mesh-bvh'])
  copyFileSync('node_modules/'+name+'/LICENSE',folder+'/'+name+'-LICENSE.txt')
const guide = readFileSync('tools/package/说明.txt','utf8')
writeFileSync(folder+'/说明.txt','\ufeff'+guide.replaceAll('\n','\r\n'))
writeFileSync(folder+'/测帧数.bat','@echo off\r\nchcp 65001 >nul\r\nstart "" "%~dp0幻梦境.exe" --benchmark\r\n')
const bytes = folderBytes(folder)
assert.ok(bytes<=2e9,'Folder exceeds 2 GB')
execFileSync('python3',['-c',`
from pathlib import Path
from sys import argv
from zipfile import ZipFile, ZIP_DEFLATED
folder = Path(argv[1])
with ZipFile(str(folder)+'.zip','w',ZIP_DEFLATED,compresslevel=1) as archive:
    for f in sorted(folder.rglob('*')):
        if f.is_file():
            archive.write(f, f.relative_to(folder.parent))
`,folder])
console.log(sites.length,'sites,',bytes,'bytes installed,',folder+'.zip')
