// node tools/node/timing.ts   How much the render node costs on top of the work itself.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { join } from 'node:path'

const base = process.env.NODE_LOCAL ?? 'http://127.0.0.1:41891'
const ask = async (path: string, value?: unknown) => (await fetch(base + path, value === undefined ? undefined : { method: 'POST', body: JSON.stringify(value) })).json()
const temp = mkdtempSync('/tmp/dreamlands/scratch/timing-')
const write = (name: string, data: Buffer | string) => { writeFileSync(join(temp, name), data); return { path: name, source: join(temp, name) } }
const page = write('index.html', `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><title>timing ${randomBytes(4).toString('hex')}</title>`)
const files = [page, write('big.bin', randomBytes(5_000_000)), ...Array.from({ length: 60 }, (_, i) => write(`small-${i}.txt`, randomBytes(16).toString('hex')))]
const goto = { do: 'goto', path: 'index.html' }, view = { width: 1280, height: 720 }
const submit = (title: string, steps: object[], more: { files?: object[]; options?: object; open?: boolean } = {}) =>
  ask('/submit', { type: 'web', title: 'timing: ' + title, timeoutSeconds: 120, files: more.files ?? [page], options: { ...view, ...more.options }, steps, open: more.open })
const step = async (id: string, n: number) => { for (;;) { const r = await ask(`/jobs/${id}/steps/${n}?wait=50`); if (r) { if (!r.ok) throw new Error(r.error); return { ...r, at: performance.now() } } } }
const finished = async (id: string) => { for (;;) { const j = await ask(`/jobs/${id}?wait=50`); if (!['queued', 'running'].includes(j.status)) return { ...j, at: performance.now() } } }
const noisy = (job: any) => Object.values<any>(job.results).flatMap(r => r.console ?? [])
const round = (n: number) => Math.round(n)
const report: Record<string, unknown> = {}

for (const kind of ['first', 'cached']) {
  const at = performance.now(), { id } = await submit(kind + ' load', [goto], { files })
  report[`load ${kind} ms`] = round((await step(id, 1)).at - at)
  report[`console ${kind}`] = noisy(await finished(id))
}
{
  const { id } = await submit('one by one', [goto], { open: true }), ms: number[] = []
  await step(id, 1)
  for (let i = 0; i < 20; i++) {
    const at = performance.now(), { first } = await ask(`/jobs/${id}/steps`, { steps: [{ do: 'eval', expression: '1+1' }] })
    ms.push((await step(id, first)).at - at)
  }
  const at = performance.now(), { first } = await ask(`/jobs/${id}/steps`, { steps: Array.from({ length: 20 }, () => ({ do: 'eval', expression: '1+1' })), end: true })
  report['20 evals in one batch ms'] = round((await step(id, first + 19)).at - at)
  ms.sort((a, b) => a - b)
  report['one eval ms (min median max)'] = [ms[0], ms[10], ms[19]].map(round)
  await finished(id)
}
{
  // Six queued jobs keep both loops busy: on each, the time from one finish to the next first step.
  const all = await Promise.all(Array.from({ length: 6 }, (_, i) => submit('queue ' + i, [goto])))
  const ran = await Promise.all(all.map(async ({ id }) => { const { at: first } = await step(id, 1), { node, at } = await finished(id); return { node, first, at } }))
  report['finish to next first step ms'] = Object.fromEntries([...new Set(ran.map(r => r.node))].map(node => {
    const own = ran.filter(r => r.node === node).sort((a, b) => a.first - b.first)
    return [node, own.slice(1).map((r, i) => round(r.first - own[i].at))]
  }))
}
{
  const pause = { do: 'eval', expression: 'new Promise(go => setTimeout(go, 3000, performance.timeOrigin))' }
  const at = performance.now(), two = await Promise.all([0, 1].map(i => submit('together ' + i, [goto, pause])))
  const ends = await Promise.all(two.map(({ id }) => finished(id)))
  report['two jobs of 3 s together ms'] = [round(Math.max(...ends.map(e => e.at)) - at), ends.map(e => e.node)]
}
{
  // The benchmark has to wait for the job before it and hold back the one after it.
  const span = (ms: number) => ({ do: 'eval', expression: `(async () => { const from = Date.now(); await new Promise(go => setTimeout(go, ${ms})); return [from, Date.now()] })()` })
  const frames = { do: 'eval', expression: `new Promise(go => { let n = 0; const from = performance.now(), tick = () => performance.now() - from < 2000 ? (n++, requestAnimationFrame(tick)) : go(n / 2); requestAnimationFrame(tick) })` }
  const before = await submit('before', [goto, span(4000)])
  await step(before.id, 1)
  const alone = await submit('benchmark', [goto, frames, span(1000), { do: 'stats' }], { options: { benchmark: true } })
  const after = await submit('after', [goto, span(500)])
  const [a, b, c] = await Promise.all([before, alone, after].map(({ id }) => finished(id)))
  const spans = { before: a.results[2].value, benchmark: b.results[3].value, after: c.results[2].value }
  report['benchmark alone'] = Object.entries(spans).every(([name, s]) => name === 'benchmark' || s[1] <= spans.benchmark[0] || s[0] >= spans.benchmark[1])
  report['benchmark spans'] = Object.fromEntries(Object.entries(spans).map(([k, s]) => [k, s.map((t: number) => t - spans.before[0])]))
  report['benchmark frames per second'] = round(b.results[2].value)
  report['benchmark stats'] = b.results[4].value
}
rmSync(temp, { recursive: true })
console.log(JSON.stringify(report, null, 1))
