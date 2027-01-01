// node tools/compare/gpu.ts <file.glb> <out dir> <size in metres> [extra views as JSON]
// Turntable, clay and colour, on the real GPU of the render node, every clip in four phases. Exit 3: node offline.
// An extra view: {"name":"head","ortho":true,"dir":[1,0,0],"at":[0,0.8,0.1],"zoom":4,"clip":"walk","time":0.25}; at is in units of size.
import { spawnSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { NodeIO } from '@gltf-transform/core'
import { bundle } from '../node/bundle.ts'
import { batch, nodeOnline, text } from '../node/remote.ts'

const [file, out, size, extra] = process.argv.slice(2)
if (!await nodeOnline()) { console.error('render node offline'); process.exit(3) }
const clips = (await new NodeIO().read(file)).getRoot().listAnimations().map(a => a.getName()), clip = clips[0]
const turn = Object.entries({ front: [0, 0.05, 1], side: [1, 0.05, 0], 'three-quarter': [0.65, 0.3, 0.75], back: [-0.5, 0.2, -0.85], top: [0, 1, 0.001] })
const views = [
  ...turn.map(([name, dir]) => ({ name, ortho: true, dir, clip })),
  ...clips.flatMap(c => [0, 0.25, 0.5, 0.75].map(time => ({ name: `${c}-${time * 100}`, ortho: true, dir: [0.8, 0.15, 0.6], clip: c, time }))),
  ...(extra ? JSON.parse(extra) : []),
]
mkdirSync(out, { recursive: true })
// A file, not a query: a dozen clips make an address longer than the node accepts.
const spec = join(out, 'spec.json')
writeFileSync(spec, JSON.stringify({ size: Number(size), views }))
const page = 'tools/compare/page.html', files = [...await bundle(process.cwd(), page, `/tmp/dreamlands/scratch/bundle-model-${basename(out)}`), { path: 'model.glb', source: resolve(file) }, { path: 'spec.json', source: resolve(spec) }]
const shots = ['clay', 'colour'].flatMap(kind => views.map(({ name }) => ({ name, kind, file: `${name}-${kind}.png` })))
const { folder } = await batch('model ' + basename(file), files, { width: 960, height: 720, timeoutSeconds: 600 }, [
  { do: 'goto', path: `${page}?file=model.glb&spec=spec.json` },
  { do: 'wait', expression: 'window.__READY__ === true', timeoutMs: 60_000 },
  // All pictures in one file: every separate step costs a journey over the network.
  { do: 'save', name: 'shots.bin', expression: text(async (wanted: { name: string; kind: string }[]) => {
    const pictures: Blob[] = []
    for (const { name, kind } of wanted) {
      window.draw(window.views.find(v => v.name === name)!, kind === 'colour')
      pictures.push(await new Promise<Blob>(done => document.querySelector('canvas')!.toBlob(b => done(b!))))
    }
    return new Blob([new Uint32Array(pictures.map(p => p.size)), ...pictures])
  }, shots) },
])
const packed = readFileSync(join(folder, 'shots.bin'))
let at = shots.length * 4
for (const [i, { file }] of shots.entries()) writeFileSync(join(out, file), packed.subarray(at, at += packed.readUInt32LE(i * 4)))
for (const kind of ['clay', 'colour'])
  spawnSync('montage', [...shots.filter(s => s.kind === kind).map(s => join(out, s.file)), '-tile', '4x', '-geometry', '640x480+3+3', `${out}/sheet-${kind}.jpg`])
console.log(out + '/sheet-clay.jpg', out + '/sheet-colour.jpg')
