// node tools/node/submit-selftest.ts   Asks the connected node to prove that it can do what the game needs.
import { join } from 'node:path'

const base = process.env.NODE_LOCAL ?? 'http://127.0.0.1:41891'
const post = async (path: string, value: unknown) => (await fetch(base + path, { method: 'POST', body: JSON.stringify(value) })).json()
const { id, folder } = await post('/submit', {
  type: 'web', title: 'self-test', timeoutSeconds: 300,
  files: [{ path: 'index.html', source: join(import.meta.dirname, 'selftest.html') }],
  options: { width: 2560, height: 1440 },
  steps: [
    { do: 'goto', path: 'index.html' },
    { do: 'wait', expression: 'window.__READY__ === true', timeoutMs: 30000 },
    { do: 'eval', expression: 'report()' },
    { do: 'eval', expression: 'draw(1.5)' },
    { do: 'shot', name: 'selftest.png', selector: 'canvas' },
    { do: 'eval', expression: 'measure(3)' },
    { do: 'eval', expression: 'outside()' },
    { do: 'eval', expression: 'compute(20)' },
    { do: 'save', name: 'selftest.bin', expression: 'binary(20000000)' },
    { do: 'trace', action: 'start', categories: ['gpu', 'cc', 'blink.user_timing'] },
    { do: 'eval', expression: 'measure(1)' },
    { do: 'trace', action: 'stop', name: 'trace.json' },
    { do: 'stats' },
  ],
})
console.log(id, 'waiting…')
for (;;) {
  const job = await (await fetch(`${base}/jobs/${id}?wait=50`)).json()
  if (['queued', 'running'].includes(job.status)) continue
  console.log(JSON.stringify(job, null, 1), '\n' + folder)
  const { 3: report, 7: outside, 8: compute, 9: saved } = job.results
  const good = job.status === 'done' && outside.value === 'blocked' && !report.value.missing.length && report.value.isolated
    && compute.value.finished === compute.value.cores && saved.value.bytes === 20_000_000
  console.log(good ? 'PASS' : 'FAIL')
  process.exitCode = good ? 0 : 1
  break
}
