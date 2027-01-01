// The browser checks on the render node: a software renderer no longer draws the whole world in time.
// The page offers what the checks use of a Playwright page, over tools/node/remote.ts.
import assert from 'node:assert/strict'
import { dirname, join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { devNull } from 'node:os'
import { globSync, rmSync, writeFileSync } from 'node:fs'
import type { Page } from 'playwright-core'
import { bundle, scratch } from '../node/bundle.ts'
import { folder, onNode, text, type RemotePage } from '../node/remote.ts'

// Before the page's own scripts: what a check registered to run on every load, and a record of
// what the page complained about, which the node forgets between two steps.
const head = `<script>{
Navigator.prototype.getGamepads = () => []
delete navigator.getGamepads
const note = (key, value) => sessionStorage.setItem(key, JSON.stringify([...JSON.parse(sessionStorage.getItem(key) ?? '[]'), value]))
for (const type of ['error', 'warn']) {
  const say = console[type].bind(console)
  console[type] = (...args) => { note('check-console', [type, args.join(' ').slice(0, 600)]); say(...args) }
}
window.__import = path => Promise.resolve(window.__modules[path])
for (const name of JSON.parse(sessionStorage.getItem('check-exposed') ?? '[]')) window[name] = (...args) => note('check-calls', [name, args])
for (const script of JSON.parse(sessionStorage.getItem('check-init') ?? '[]')) (0, eval)(script)
}</script>`

type Options = { timeout?: number; polling?: number }
const sleep = (ms: number) => new Promise(done => setTimeout(done, ms))

function page(remote: RemotePage, errors: string[]) {
  let queue: Promise<unknown> = Promise.resolve()
  // The node takes one step after another, whoever asks.
  const step = <T>(run: () => Promise<T>) => {
    const next = queue.then(run)
    queue = next.catch(() => {})
    return next
  }
  const exposed = new Map<string, (...args: any[]) => unknown>()
  const warnings: string[] = []
  let path = 'blank.html', loaded = false
  const source = (call: unknown, arg?: unknown) => text(call as Function, arg).replaceAll('import(', '__import(')
  async function drain() {
    const [lines, calls] = await step(() => remote.evaluate<[[string, string][], [string, unknown[]][]]>(
      `['check-console','check-calls'].map(key => { const list = JSON.parse(sessionStorage.getItem(key) ?? '[]'); sessionStorage.removeItem(key); return list })`))
    for (const [type, line] of lines) {
      if (type === 'warn') warnings.push(line)
      if (type === 'error' || line.includes('GL_INVALID')) errors.push(line)
    }
    for (const [name, args] of calls) exposed.get(name)!(...args)
  }
  async function evaluate(call: unknown, arg?: unknown) {
    const value = await step(() => remote.evaluate(source(call, arg)))
    await drain()
    return value
  }
  async function goto(to: string) {
    path = !to || to.startsWith('?') ? 'index.html' + to : to
    loaded = true
    await step(() => remote.goto(path))
    await drain()
  }
  async function register(key: string, value: string) {
    if (!loaded) await goto('blank.html')
    await evaluate(([key, value]: string[]) => sessionStorage.setItem(key, JSON.stringify([...JSON.parse(sessionStorage.getItem(key) ?? '[]'), value])), [key, value])
  }
  const wait = async (call: unknown, arg?: unknown, options: Options = {}) => {
    const expression = source(call, arg)
    // The node names no line: say what was waited for.
    await step(() => remote.waitForFunction(expression, options.timeout ?? 30_000))
      .catch((error: Error) => { throw new Error(error.message + ' waiting for ' + expression.slice(0, 300)) })
    await drain()
  }
  // Playwright's ':visible' is no selector of the browser's own.
  const find = (selector: string) => `[...document.querySelectorAll(${JSON.stringify(selector.replace(':visible', ''))})]` +
    (selector.includes(':visible') ? `.filter(e => e.checkVisibility({ visibilityProperty: true }))` : '')
  async function click(selector: string) {
    await step(() => remote.waitForFunction(`(() => { const e = ${find(selector)}[0]; return !!e && e.checkVisibility({ visibilityProperty: true }) && !e.disabled })()`, 30_000))
    const [x, y] = await evaluate(`(() => { const e = ${find(selector)}[0]; e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2] })()`) as number[]
    await mouse(x, y)
  }
  async function mouse(x: number, y: number) {
    for (const action of ['move', 'down', 'up'] as const) await step(() => remote.mouse(action, x, y))
    await drain()
  }
  // The node knows keys by their code, not by what they print.
  const codes: Record<string, string> = { '=': 'Equal', '-': 'Minus' }
  const key = (action: 'down' | 'up' | 'press') => async (name: string) => {
    await step(() => remote.key(action, codes[name] ?? name))
    await drain()
  }
  const focus = (selector: string) => evaluate(`${find(selector)}[0].focus()`)
  return {
    goto,
    reload: () => goto(path),
    evaluate,
    waitForFunction: wait,
    waitForSelector: (selector: string, options?: Options) =>
      wait(`(() => { const e = ${find(selector)}[0]; return !!e && e.checkVisibility({ visibilityProperty: true }) })()`, undefined, options),
    keyboard: { press: key('press'), down: key('down'), up: key('up') },
    mouse: { click: mouse },
    click,
    focus,
    locator: (selector: string) => ({ count: () => evaluate(`${find(selector)}.length`), click: () => click(selector), focus: () => focus(selector) }),
    setViewportSize: (size: { width: number; height: number }) => step(() => remote.setViewportSize(size)),
    screenshot: ({ path }: { path: string }) => step(() => remote.screenshot(path)),
    addInitScript: (call: unknown, arg?: unknown) => register('check-init', source(call, arg)),
    async exposeFunction(name: string, call: (...args: any[]) => unknown) {
      exposed.set(name, call)
      await register('check-exposed', name)
      await evaluate(`window[${JSON.stringify(name)}] = (...args) => sessionStorage.setItem('check-calls', JSON.stringify([...JSON.parse(sessionStorage.getItem('check-calls') ?? '[]'), [${JSON.stringify(name)}, args]]))`)
    },
    // Only the next matching request of the page is answered with this body.
    async route(pattern: string, answer: (route: { fulfill(response: { body: string }): void }) => void) {
      let body = ''
      answer({ fulfill: response => { body = response.body } })
      await evaluate(([end, body]: string[]) => {
        const ask = window.fetch
        window.fetch = (input, init) => {
          if (!String(input instanceof Request ? input.url : input).endsWith(end)) return ask(input, init)
          window.fetch = ask
          return Promise.resolve(new Response(body))
        }
      }, [pattern.replace('**', ''), body])
    },
    waitForEvent(_: 'console', matches: (message: { type(): string; text(): string }) => boolean) {
      return { then: (done: (value?: unknown) => void, fail: (error: unknown) => void) => (async () => {
        const until = Date.now() + 30_000
        while (!warnings.some(line => matches({ type: () => 'warning', text: () => line }))) {
          assert.ok(Date.now() < until, 'no such warning')
          await sleep(300)
          await drain()
        }
      })().then(done, fail) }
    },
  }
}

const main = () => dirname(execFileSync('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], {
  encoding: 'utf8', env: { ...process.env, GIT_CONFIG_GLOBAL: devNull },
}).trim())

/** `modules` are the paths the check imports in the page. `concepts` sends the approved pictures along. */
export async function nodeCheck(title: string, options: { pages?: string[]; modules: string[]; concepts?: boolean; timeoutSeconds?: number },
  run: (page: Page, url: string) => Promise<void>) {
  const root = process.cwd(), files = new Map<string, { path: string; source: string; type?: string }>()
  const built: string[] = []
  for (const html of options.pages ?? ['index.html']) {
    built.push(`${scratch}/check-${title.replace(/\W+/g, '-')}-${html}`)
    for (const file of await bundle(root, html, built.at(-1)!, { modules: options.modules, head }))
      files.set(file.path, file)
  }
  // The relief page reads the raw fields, which no build of the game carries.
  if (options.pages?.includes('world.html'))
    for (const file of folder(join(root, 'build/assets/world'), 'world/')) if (!file.path.includes('page-')) files.set(file.path, file)
  const blank = resolve(scratch, 'blank.html')
  writeFileSync(blank, '<!doctype html><title>blank</title>')
  files.set('blank.html', { path: 'blank.html', source: blank })
  if (options.concepts) for (const name of globSync('concept/**/*.png', { cwd: main() })) {
    const path = name.slice(0, -'.png'.length)
    files.set(path, { path, source: join(main(), name), type: 'image/png' })
  }
  // Each bundle holds every baked file of the world.
  const clean = () => built.forEach(folder => rmSync(folder, { recursive: true, force: true }))
  await onNode(title, [...files.values()], { width: 1280, height: 720, timeoutSeconds: options.timeoutSeconds ?? 1800 }, async remote => {
    const errors: string[] = []
    try {
      await run(page(remote, errors) as unknown as Page, '')
    } finally {
      errors.push(...remote.messages.filter(m => m.type === 'pageerror' || m.type === 'error' || m.text.includes('GL_INVALID')).map(m => m.text))
      if (errors.length) console.log([...new Set(errors)].join('\n').slice(0, 4000))
    }
    assert.deepEqual([...new Set(errors)], [])
  }).finally(clean)
}
