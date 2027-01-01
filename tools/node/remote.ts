// A page on the render node, with the few methods of a Playwright page that our tools use.
import { copyFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'

const base = process.env.NODE_LOCAL ?? 'http://127.0.0.1:41891'
// A kept connection may close under the next request during hour-long jobs.
const headers = { connection: 'close' }
// Frame times are judged on a card at home. ANYWHERE=1 lets a rented one do all the rest while that is away.
const rented = !!process.env.ANYWHERE
const ask = async (path: string, value?: unknown) => {
  const response = await fetch(base + path, value === undefined ? { headers } : { method: 'POST', headers, body: JSON.stringify(value) })
  const answer = await response.json()
  if (!response.ok) throw new Error(answer.error)
  return answer
}

/** Whether someone would take a job; `anywhere` counts rented cards too. */
export async function nodeOnline(anywhere = rented) {
  return (await nodes()).some(n => n.can.includes('web') && n.secondsAgo < 60 && (anywhere || !n.place))
}
export const nodes = async (): Promise<{ can: string[]; secondsAgo: number; place?: string }[]> => ask('/nodes').catch(() => [])
export const folder = (root: string, prefix = '') => readdirSync(root, { recursive: true, withFileTypes: true }).filter(e => e.isFile()).map(e => {
  const source = join(e.parentPath, e.name)
  return { path: prefix + relative(root, source), source }
})

export type BundleFile = { path: string; source: string; type?: string }

export interface RemotePage {
  goto(path: string): Promise<void>
  evaluate<R, A = undefined>(call: string | ((arg: A) => R | Promise<R>), arg?: A): Promise<R>
  waitForFunction(call: string | (() => unknown), timeoutMs?: number): Promise<void>
  setViewportSize(size: { width: number; height: number }): Promise<void>
  screenshot(path: string, selector?: string): Promise<void>
  save(path: string, expression: string): Promise<void>
  key(action: 'down' | 'up' | 'press', code: string): Promise<void>
  mouse(action: 'move' | 'down' | 'up', x: number, y: number): Promise<void>
  stats(): Promise<Record<string, number>>
  messages: { type: string; text: string }[]
}
export const text = (call: string | Function, arg?: unknown) => typeof call === 'string' ? call : `(${call})(${JSON.stringify(arg) ?? ''})`

/** A job whose steps are all known beforehand: one submission, no waiting between steps. Shots and saves lie in `folder` afterwards. */
export async function batch(title: string, files: BundleFile[],
  options: { width: number; height: number; benchmark?: boolean; anywhere?: boolean; timeoutSeconds?: number }, steps: { do: string; [key: string]: unknown }[]) {
  const { timeoutSeconds, ...view } = { ...options, ...(rented && { anywhere: true }) }
  const { id } = await ask('/submit', { type: 'web', title, files, options: view, timeoutSeconds, steps })
  // A killed client must not leave its job running: a benchmark keeps the whole node to itself.
  const abandon = () => void ask(`/jobs/${id}/cancel`, {}).finally(() => process.exit(1))
  for (const signal of ['SIGTERM', 'SIGINT'] as const) process.once(signal, abandon)
  for (;;) {
    const job = await ask(`/jobs/${id}?wait=50`)
    if (['queued', 'running'].includes(job.status)) continue
    for (const signal of ['SIGTERM', 'SIGINT'] as const) process.off(signal, abandon)
    if (job.status !== 'done') throw new Error(`${title}: ${job.error ?? job.status}`)
    const results: { value: any; ms: number; console?: RemotePage['messages'] }[] = steps.map((_, n) => job.results[n + 1])
    return { folder: job.folder as string, node: job.node as string, results }
  }
}

export async function onNode(title: string, files: BundleFile[],
  options: { width: number; height: number; benchmark?: boolean; anywhere?: boolean; timeoutSeconds?: number }, run: (page: RemotePage) => Promise<void>) {
  const { timeoutSeconds, ...view } = { ...options, ...(rented && { anywhere: true }) }
  const { id, folder: results } = await ask('/submit', { type: 'web', title, files, options: view, timeoutSeconds, open: true })
  const messages: RemotePage['messages'] = []
  let shots = 0
  async function step(value: object) {
    const { first } = await ask(`/jobs/${id}/steps`, { steps: [value] })
    for (;;) {
      const result = await ask(`/jobs/${id}/steps/${first}?wait=50`)
      if (!result) continue
      messages.push(...result.console ?? [])
      if (!result.ok) throw new Error(result.error)
      return result.value
    }
  }
  async function fetched(path: string, value: object) {
    const name = `${++shots}-` + path.split('/').at(-1)!.replace(/[^a-z0-9._-]/gi, '-')
    await step({ ...value, name })
    copyFileSync(join(results, name), path)
  }
  try {
    await run({
      messages,
      goto: path => step({ do: 'goto', path }),
      evaluate: (call, arg) => step({ do: 'eval', expression: text(call, arg) }),
      waitForFunction: (call, timeoutMs = 60_000) => step({ do: 'wait', expression: text(call), timeoutMs }),
      setViewportSize: size => step({ do: 'viewport', ...size }),
      screenshot: (path, selector) => fetched(path, { do: 'shot', selector }),
      save: (path, expression) => fetched(path, { do: 'save', expression }),
      key: (action, code) => step({ do: 'key', action, code }),
      mouse: (action, x, y) => step({ do: 'mouse', action, x, y }),
      stats: () => step({ do: 'stats' }),
    })
    await ask(`/jobs/${id}/steps`, { end: true })
  } catch (error) {
    await ask(`/jobs/${id}/cancel`, {})
    throw error
  }
}
