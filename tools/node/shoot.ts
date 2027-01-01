// Pictures and frame times of this worktree on the real GPU of the render node.
// node tools/node/shoot.ts [--size 2560x1440] [--time] [--eval "js"] <page with query> <out.png> [<page> <out.png> …]
// --time takes the card for itself. tools/node/price.ts tells what each pass costs, --time only the whole frame.
// Pages follow our convention: window.__READY__ when drawn. Exits 3 when the node is offline: use pnpm shots then.
import { copyFileSync, mkdirSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { bundle, scratch } from './bundle.ts'
import { batch, nodeOnline, text } from './remote.ts'

const args = process.argv.slice(2), root = process.cwd()
const flag = (name: string) => { const i = args.indexOf(name); return i < 0 ? undefined : args.splice(i, 2)[1] }
const [width, height] = (flag('--size') ?? '1920x1080').split('x').map(Number), script = flag('--eval')
const time = args.includes('--time') && args.splice(args.indexOf('--time'), 1).length > 0
if (!await nodeOnline(!time)) { console.error('render node offline'); process.exit(3) }
const pairs = args.flatMap((page, i) => i % 2 ? [] : [[page, args[i + 1]]])
const timing = () => (async () => {
  const { graph, draw } = (window as any).dreamlands, gl = graph.renderer.getContext(), pixel = new Uint8Array(4)
  const frame = () => { const at = performance.now(), report = draw(0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); return [performance.now() - at, report] as const }
  // The card leaves its idle clock slowly. Go on until a round repeats the one before.
  for (let last = 0, round = 0; ; round++) {
    const runs = Array.from({ length: 120 }, frame), ms = runs.map(r => r[0]).sort((a, b) => a - b), { triangles, calls } = runs[0][1]
    const steady = Math.abs(ms[60] / last - 1) < .02
    if (steady || round === 11) return { median: +ms[60].toFixed(2), p99: +ms[118].toFixed(2), steady, triangles, calls }
    last = ms[60]
    await new Promise(requestAnimationFrame)
  }
})()
let failed = false
await Promise.all([...new Set(pairs.map(([page]) => page.split('?')[0]))].map(async html => {
  const files = await bundle(root, html, `${scratch}/bundle-${html.replace(/\W/g, '-')}`)
  const wanted = pairs.filter(([p]) => p.split('?')[0] === html)
  const groups = wanted.map(([path], i) => [
    { do: 'goto', path }, { do: 'wait', expression: 'window.__READY__ === true', timeoutMs: 120_000 },
    ...script ? [{ do: 'eval', expression: script, print: true }] : [],
    ...time ? [{ do: 'eval', expression: text(timing), print: true }] : [],
    { do: 'shot', name: i + '.png' },
  ])
  const { folder, results } = await batch(basename(root), files, { width, height, benchmark: time, anywhere: !time, timeoutSeconds: time ? 3000 : 600 }, groups.flat())
  for (const [i, [, out]] of wanted.entries()) {
    const own = results.splice(0, groups[i].length)
    mkdirSync(dirname(out), { recursive: true })
    copyFileSync(join(folder, i + '.png'), out)
    const errors = own.flatMap(r => r.console ?? []).filter(m => ['error', 'pageerror'].includes(m.type))
    failed ||= errors.length > 0
    console.log(out, ...own.filter((_, n) => 'print' in groups[i][n]).map(r => JSON.stringify(r.value)), errors.length ? JSON.stringify(errors).slice(0, 1500) : '')
  }
}))
process.exitCode = failed ? 1 : 0
