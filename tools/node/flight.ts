// node tools/node/flight.ts [crossing|city|harbour|sentinels]   The recorded benchmark flight at 1440p on the real GPU, in a window without vertical sync.
import assert from 'node:assert/strict'
import { writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { basename } from 'node:path'
import { quality } from '../../src/core/quality.ts'
import { flight } from '../package/flight.ts'
import { bundle, scratch } from './bundle.ts'
import { batch, nodeOnline } from './remote.ts'

const {values,positionals}=parseArgs({allowPositionals:true,options:{tier:{type:'string',default:'high'}}})
assert.ok(Object.hasOwn(quality,values.tier),'Unknown tier '+values.tier)
const root = process.cwd(), name=positionals[0] ?? 'crossing'
const out = `${scratch}/flight-${name}`
if (!await nodeOnline()) { console.error('render node offline'); process.exit(3) }
const files = await bundle(root, 'index.html', out)
const course = flight('build/assets/world',name)
writeFileSync(out + '/flight.json', JSON.stringify(course))
const { results } = await batch('flight ' + basename(root), [...files, { path: 'flight.json', source: out + '/flight.json' }],
  { width: 2560, height: 1440, benchmark: true, timeoutSeconds: 1500 }, [
    { do: 'goto', path: 'index.html?benchmark&tier='+values.tier },
    { do: 'wait', expression: 'window.__READY__ === true', timeoutMs: 120_000 },
    { do: 'wait', expression: `window.__FLIGHT__ || window.__ERROR__`, timeoutMs: 340_000 },
    { do: 'eval', expression: `({ error:window.__ERROR__,report: window.__FLIGHT__, peak: window.dreamlands.graph.gpu.queue.peak, heap:performance.memory.usedJSHeapSize, text: document.body.innerText, slowest: window.__FLIGHT__?.intervalsMs.toSorted((a, b) => b - a).slice(0, 12).map(Math.round), frames: window.__FLIGHT__?.intervalsMs.length })` },
    { do: 'stats' },
  ])
const {report,peak,heap}=results[3].value
assert.ok(report,results[3].value.error)
assert.equal(report.path,course.seed)
assert.equal(report.steps,course.samples.length)
writeFileSync(out+'/report.json',JSON.stringify({...report,peak,heap}))
console.log(results[3].value.text, {tier:report.tier,readyMs:report.readyMs,peak,heap,stalls:report.stalls.length},report.cpu, results[3].value.slowest, results[3].value.frames, results[4].value)
const errors = results.flatMap(r => r.console ?? []).filter(m => ['error', 'pageerror'].includes(m.type))
if (errors.length) console.log(JSON.stringify(errors).slice(0, 2000))
assert.ok(report.AC6,'AC6 failed')
process.exitCode = errors.length ? 1 : 0
