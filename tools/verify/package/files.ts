import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { createReadStream, globSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { folderBytes } from '../../../electron/report.ts'
import { stems, type Library } from '../../../src/audio/types.ts'
import passages from '../../../content/passages.json' with { type:'json' }
import type { Model } from '../../../src/creatures/dreamer/data.ts'
import { families, pageSize } from '../../../src/life/data.ts'
import { readBinary } from '../../bake/binary.ts'
import { app, folder, runtime, version } from '../../package/runtime.ts'
import { runtimeWorld, worldSites } from '../../world/runtime.ts'
import { flightWorld } from '../../package/flight.ts'
import { Player, type Recording } from '../../../src/travel/benchmark.ts'
import { Simulation } from '../../../src/travel/simulation.ts'

const root = app+'/web'
const text = (path:string) => readFileSync(path,'utf8')
function files(dir: string) {
  const names:string[] = []
  for (const f of readdirSync(dir,{ recursive:true,withFileTypes:true })) {
    assert.ok(!f.isSymbolicLink(),f.name)
    if (f.isFile()) names.push(relative(dir,join(f.parentPath,f.name)))
  }
  return names
}

// Hash in directory order to compare large archives without a second extraction.
async function archive(zip:string, dir:string, skip:string[] = []) {
  const names = execFileSync('unzip',['-Z1',zip],{ encoding:'utf8',maxBuffer:64*1024*1024 }).trim().split('\n')
    .filter(name => !name.endsWith('/') && !skip.includes(name))
  assert.equal(new Set(names).size,names.length)
  const disk = createHash('sha256'), archive = createHash('sha256')
  const child = spawn('unzip',['-p',zip,...(skip.length ? ['-x',...skip] : [])])
  const exit = once(child,'close')
  for await (const data of child.stdout) archive.update(data)
  assert.equal((await exit)[0],0)
  for (const name of names) {
    assert.doesNotMatch(name,/(^\/|\\|\.\.)/)
    for await (const data of createReadStream(join(dir,name))) disk.update(data)
  }
  assert.equal(disk.digest('hex'),archive.digest('hex'),zip)
  return names
}

function references() {
  const prose = (s:string) => s.replace(/[^\p{L}\p{N}]/gu,'')
  const fragments = new Set<string>()
  const sources = globSync('reference/{en,text-utf8}/*.txt')
  if (!sources.length) console.log('No texts in reference/: the package is not compared with them.')
  for (const path of sources) {
    const source = prose(text(path))
    for (let i=0; i+24<=source.length; i+=4) fragments.add(source.slice(i,i+24))
  }
  return (name:string,contents:string) => {
    assert.doesNotMatch(contents,/_fixture|\/reference\/|sourceMappingURL|sourcesContent|content\/(voices|ambience|passages)/i)
    const clean = prose(contents)
    for (let i=0; i+24<=clean.length; i++)
      if (fragments.has(clean.slice(i,i+24))) throw Error('Reference text in '+name)
  }
}

function replay(path:Recording) {
  assert.equal(path.seed,'p2-celephais-serannian-v2')
  assert.equal(path.samples.slice(0,1800).filter(s=>s.free).length,1800)
  const world=flightWorld(root+'/world')
  const pins=new Set<string>()
  const sim=new Simulation({...world,residence:{
    collisionReady:id=>pins.has(id),
    pin(id) { pins.add(id); return ()=>pins.delete(id) },
  }},path.settings,path.start.frame,path.start.position)
  const player=new Player(path)
  player.start(sim)
  const segments=new Set<number>()
  let boarding=false,aboard=false,landed=false,stride=0
  while(!player.done) {
    const input=player.next(sim)
    assert.ok(!player.waiting)
    sim.step(input)
    boarding ||= sim.authority==='boarding'
    aboard ||= sim.mode==='aboard' && sim.vehicle?.kind==='galley'
    const j=sim.journey
    if (j) {
      assert.ok(j.active && pins.has('celephais') && pins.has('serannian'))
      assert.equal(j.route.id,'celephais-serannian')
      segments.add(j.index)
      stride=Math.max(stride,j.deck!.stride)
    }
    landed ||= segments.size===2 && !sim.journey
  }
  assert.deepEqual([...segments],[0,1])
  assert.ok(boarding && aboard && landed && stride>1)
  assert.equal(pins.size,0)
  // She moors with the traveller still on the foredeck.
  assert.ok(sim.mode==='walk' && world.contact.grounded && Math.abs(sim.position.y-8000)<.5)
  assert.ok(Math.hypot(sim.position.x-288,sim.position.z+28)<6)
  console.log(path.samples.length,'ticks through boarding, deck, sea, sky and supported arrival')
}

async function manifests() {
  const checked = new Map<string,number>()
  const payloads = new Set<string>()
  function asset(path:string, bytes?:number) {
    assert.match(path,/^(?:[\w-]+\/)*[\w.-]+$/)
    if (!checked.has(path)) {
      const file = root+'/'+path, stat = statSync(file)
      assert.ok(stat.isFile() && stat.size>0,path)
      if (path.endsWith('.bin')) {
        const data = readBinary(file)
        if (path.startsWith('sites/')) {
          const key = dirname(path)+'/'+createHash('sha256').update(data).digest('hex')
          assert.ok(!payloads.has(key),'Duplicate site payload '+path)
          payloads.add(key)
        }
        checked.set(path,data.byteLength)
      } else checked.set(path,stat.size)
    }
    if (bytes!==undefined) assert.equal(checked.get(path),bytes,path)
  }
  function visit(base:string, data:unknown) {
    if (!data || typeof data!=='object') return
    for (const [key,value] of Object.entries(data)) {
      if (typeof value==='string' && (['path','audio','file'].includes(key) || /\.(bin|opus|woff2|json)$/.test(value)))
        asset(base+'/'+value,(data as {bytes?:number}).bytes)
      else visit(base,value)
    }
  }
  const scan = references()
  const library:Library & {fonts:string[][]} = JSON.parse(text(root+'/audio/manifest.json'))
  for (const [id,name] of library.fonts) {
    asset('audio/'+id+'.woff2')
    asset('audio/'+name+'-OFL.txt')
  }
  asset('audio/FluidR3-LICENSE.txt')
  for (const [place,{sounds,theme}] of Object.entries(library.regions)) {
    asset('audio/ambience/places/'+place+'.opus')
    for (const id of sounds) asset('audio/ambience/'+id+'.opus')
    for (const stem of stems) asset('audio/music/'+theme+'/'+stem+'.opus')
  }
  for (const { audio } of library.clips) asset('audio/'+audio)
  // Loaded by name, listed in no manifest.
  for (const name of ['flora/leaves','flora/trees','flora/vapour','plots/plots']) asset(name+'.bin')
  const world = await worldSites()
  const { sites } = world
  for (const { id } of sites) asset('sites/'+id+'/manifest.json')
  for (const [name,bytes] of runtimeWorld(root+'/world',world)) {
    asset('world/'+name,bytes)
    if (name.endsWith('.json')) assert.equal(text(root+'/world/'+name),text('build/assets/world/'+name))
  }
  for (const part of ['life','dreamer']) assert.deepEqual(files(root+'/'+part).sort(),files('build/assets/'+part).sort())
  replay(JSON.parse(text(root+'/flight.json')))
  const yard=JSON.parse(text('build/vite-manifest.json'))['build/yard/ships.bin'].file
  asset(yard,JSON.parse(text('build/yard/ships.json')).bytes)
  for (const family of Object.keys(families)) {
    const base = 'life/'+family
    asset(base+'.json')
    const { pages } = JSON.parse(text(root+'/'+base+'.json'))
    for (let i=0; i<pages; i++) asset(base+i+'.bin',pageSize*8)
  }
  asset('dreamer/model.json')
  const model:Model = JSON.parse(text(root+'/dreamer/model.json'))
  visit('dreamer',model.levels)
  const stride = 3+4*model.bones.length
  asset('dreamer/keys.bin',4*Math.max(...Object.values(model.clips).map(c=>c.start+(c.frames+1)*stride)))
  for (const name of files(root)) {
    assert.doesNotMatch(name,/(^|\/)(_.*|tests?|reference|fixtures?)(\/|$)|\.(test|spec)\./i)
    const file = root+'/'+name
    assert.ok(readFileSync(file).equals(readFileSync('build/web/'+name)),name)
    if (name.endsWith('/manifest.json')) {
      const manifest = JSON.parse(text(file))
      visit(dirname(name),manifest)
      if (name==='audio/manifest.json') {
        // Only the approved public-domain lines may match English source text.
        assert.equal(library.passages.length,passages.length)
        for (const [i,p] of library.passages.entries()) {
          assert.equal(p.id,passages[i].id)
          assert.deepEqual(p.lines,passages[i].lines)
          for (const line of p.lines) line.en=''
        }
        scan(name,JSON.stringify(library))
      } else {
        if (name.startsWith('sites/')) {
          assert.deepEqual(manifest.dependencies,[])
          assert.equal(name,'sites/'+manifest.id+'/manifest.json')
        }
        scan(name,text(file))
      }
      asset(name)
    }
  }
  assert.deepEqual(files(root).sort(),files('build/web').sort())
  for (const name of files(root)) {
    const file = root+'/'+name
    if (/\.glb$/.test(name)) {
      const id = name.replace(/^assets\/(.+)-[\w-]{8}\.glb$/,'$1')
      assert.ok(readFileSync(file).equals(readFileSync('build/models/'+id+'.glb')),name)
    } else if (name===yard) {
      assert.ok(readFileSync(file).equals(readFileSync('build/yard/ships.bin')),name)
    } else if (/\.(bin|opus|woff2)$/.test(name))
      assert.ok(readFileSync(file).equals(readFileSync('build/assets/'+name)),name)
    else if (!name.endsWith('/manifest.json')) scan(name,text(file))
    if (/^(life|dreamer)\/.+\.json$/.test(name)) assert.equal(text(file),text('build/assets/'+name))
    if (checked.has(name)) continue
    assert.match(name,/^(?:index\.html|title\.svg|sentinels\.svg|flight\.json|assets\/[\w.-]+-[\w-]+\.(?:css|js|glb))$/)
  }
  console.log(sites.length,'sites,',library.clips.length,'clips,',checked.size,'manifest files,',files(root).length,'web files')
  return scan
}

export async function verifyFiles() {
  const bytes = folderBytes(folder), zipBytes = statSync(folder+'.zip').size
  assert.ok(bytes<=2e9 && zipBytes<=2e9)
  const shipped = files(folder)
  assert.equal(text(folder+'/version'),version)
  assert.match(text(folder+'/测帧数.bat'),/"%~dp0幻梦境\.exe" --benchmark\r\n/)
  assert.equal(JSON.parse(text(app+'/package.json')).main,'main.js')
  const runtimeFiles = await archive(runtime(),folder,['electron.exe','resources/default_app.asar'])
  assert.equal(JSON.parse(text(folder+'/vk_swiftshader_icd.json')).ICD.library_path,'.\\vk_swiftshader.dll')
  assert.ok(runtimeFiles.includes('vk_swiftshader.dll'))
  const extra = ['测帧数.bat','说明.txt','three-LICENSE.txt','three-mesh-bvh-LICENSE.txt',
    ...['package.json','main.js','static.js','report.js','adapters.js','preload.cjs'].map(f => 'resources/app/'+f)]
  const expected = [...runtimeFiles,...extra,'幻梦境.exe',...files(root).map(path => 'resources/app/web/'+path)]
  assert.deepEqual(shipped.sort(),expected.sort())
  const scan = await manifests()
  for (const file of extra) scan(file,text(folder+'/'+file))
  execFileSync('node',['electron/executable.ts','verify'],{ stdio:'inherit' })
  const zipped = await archive(folder+'.zip',dirname(folder))
  assert.deepEqual(zipped.sort(),shipped.map(n => '幻梦境/'+n).sort())
  console.log(shipped.length,'files,',bytes,'bytes installed,',zipBytes,'bytes zipped, archive and Electron files match')
}
