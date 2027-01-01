// A render node on Linux: rented machines (tools/node/cloud) and tests of the server on this one.
// The one on the client's Windows machine is written from docs/渲染节点接口.md.
import { execFileSync, spawn } from 'node:child_process'
import { once as event } from 'node:events'
import { createHash, randomUUID } from 'node:crypto'
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, rmdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { chromium, type Page } from 'playwright-core'

const { NODE_URL = 'http://127.0.0.1:41890', NODE_CACHE = '/tmp/dreamlands/node-cache', CHROME, CHROME_ARGS = '', NODE_FAKE, NODE_NAME: name = 'reference', NODE_PLACE: place } = process.env
const once = process.argv.includes('--once')
mkdirSync(NODE_CACHE, { recursive: true })
const call = (method: string, path: string, body?: unknown, headers = {}) => fetch(NODE_URL + '/v1/' + path, {
  method, headers: { 'x-dream-node': '1', 'x-node-name': name, ...headers },
  body: body instanceof Uint8Array ? body as BodyInit : body === undefined ? undefined : JSON.stringify(body),
})
// Several of these programs share one cache.
const part = name + '.part'
const sha = (data: Uint8Array) => createHash('sha256').update(data).digest('hex')

async function fetchMissing(missing: [string, number][]) {
  while (missing.length) {
    const some: string[] = []
    for (let bytes = 0; missing.length && (!bytes || bytes + missing[0][1] < 200e6);) {
      const [hash, size] = missing.shift()!
      some.push(hash)
      bytes += size
    }
    const data = Buffer.from(await (await call('POST', 'batch', { sha256: some })).arrayBuffer())
    for (let at = 0; at < data.length;) {
      const hash = data.toString('latin1', at, at + 64), end = at + 72 + Number(data.readBigUInt64BE(at + 64)), file = data.subarray(at + 72, end)
      if (sha(file) !== hash) throw new Error('hash ' + hash)
      writeFileSync(join(NODE_CACHE, part), file)
      renameSync(join(NODE_CACHE, part), join(NODE_CACHE, hash))
      at = end
    }
  }
}
async function run(browser: Awaited<ReturnType<typeof chromium.launch>>, job: any) {
  const files = new Map<string, { sha256: string; bytes: number; type: string }>()
  const sizes = new Map<string, number>(job.files.map((f: any) => [f.sha256, f.bytes]))
  // One at a time: the next program finds what this one has fetched. start.sh clears what a killed one leaves.
  const turn = join(NODE_CACHE, 'turn')
  for (;;) try { mkdirSync(turn); break } catch { await new Promise(go => setTimeout(go, 500)) }
  try { await fetchMissing([...sizes].filter(([h]) => !existsSync(join(NODE_CACHE, h)))) } finally { rmdirSync(turn) }
  for (const { path, sha256, bytes, type } of job.files) files.set('/' + path, { sha256, bytes, type })
  const saves = new Map<string, string>()
  const sinks = new Map<string, NodeJS.WritableStream>()
  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url!, 'http://x'), file = files.get(decodeURIComponent(pathname))
    const target = request.method === 'POST' ? saves.get(pathname) : undefined
    // Isolation gives the page shared memory, so WebAssembly may use every core.
    const isolate = { 'cross-origin-opener-policy': 'same-origin', 'cross-origin-embedder-policy': 'require-corp', 'cross-origin-resource-policy': 'same-origin' }
    const sink = request.method === 'POST' ? sinks.get(pathname) : undefined
    if (sink) {
      // Whole frames at once: waiting on the pipe after every small piece costs more than the encoding.
      const parts: Buffer[] = []
      for await (const chunk of request) parts.push(chunk)
      if (!sink.write(Buffer.concat(parts))) await event(sink, 'drain')
      response.writeHead(200, isolate).end()
    } else if (target) {
      saves.delete(pathname)
      await pipeline(request, createWriteStream(target))
      response.writeHead(200, isolate).end()
    } else if (file) {
      response.writeHead(200, { 'content-type': file.type, 'content-length': file.bytes, ...isolate })
      createReadStream(join(NODE_CACHE, file.sha256)).pipe(response)
    }
    else response.writeHead(404).end()
  }).listen(0, '127.0.0.1')
  // A 4K frame takes seconds; by default the server hangs up after five, just as the page sends the next one.
  server.keepAliveTimeout = 3_600_000
  await new Promise(done => server.once('listening', done))
  const save = async (page: Page, expression: string) => {
    const path = '/__save/' + randomUUID(), target = join(NODE_CACHE, part)
    saves.set(path, target)
    await page.evaluate(`(async () => { const r = await fetch('${path}', { method: 'POST', body: await (${expression}) }); if (!r.ok) throw new Error('save ' + r.status) })()`)
    return target
  }
  // Raw ten bit frames from the page go to the card's own encoder, which Chrome on Linux cannot reach.
  const encode = async (page: Page, { expression, width, height, fps, bitrate }: any) => {
    const path = '/__encode/' + randomUUID(), target = join(NODE_CACHE, part)
    const ffmpeg = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'yuv420p10le', '-s', `${+width}x${+height}`, '-r', `${+fps}`, '-i', '-',
      '-c:v', 'hevc_nvenc', '-preset', 'p6', '-tune', 'hq', '-profile:v', 'main10', '-pix_fmt', 'p010le', '-rc', 'vbr', '-b:v', `${+bitrate}`, '-maxrate', `${1.5 * bitrate}`, '-bufsize', `${2 * bitrate}`, '-g', '48', '-bf', '3',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-f', 'hevc', target], { stdio: ['pipe', 'ignore', 'pipe'] })
    let complaint = ''
    ffmpeg.stderr.on('data', d => complaint += d)
    ffmpeg.stdin.on('error', () => {})
    const ended = new Promise<number | null>(done => ffmpeg.once('close', done))
    sinks.set(path, ffmpeg.stdin)
    try {
      await page.evaluate(`(${expression})('${path}').then(() => {})`)
      ffmpeg.stdin.end()
      if (await ended !== 0) throw new Error('ffmpeg: ' + complaint.slice(-500))
    } catch (error) {
      ffmpeg.kill()
      throw complaint ? new Error('ffmpeg: ' + complaint.slice(-500)) : error
    } finally { sinks.delete(path) }
    return target
  }
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`
  const context = await browser.newContext({ viewport: { width: job.options.width, height: job.options.height } })
  // Filtering requests sends every body through the debugging pipe: seconds for each raw frame of an encode job.
  if (!job.steps.some((s: any) => s.do === 'encode'))
    await context.route('**/*', route => /^(blob|data):/.test(route.request().url()) || route.request().url().startsWith(origin) ? route.continue() : route.abort())
  const page = await context.newPage()
  let lines: { type: string; text: string }[] = []
  page.on('console', m => lines.push({ type: m.type(), text: m.text() }))
  page.on('pageerror', e => lines.push({ type: 'pageerror', text: e.message }))
  try {
    // Without steps the answer is a refusal: the job is no longer ours.
    let { steps, end } = await (await call('GET', `jobs/${job.id}/steps?after=0&wait=25`)).json(), after = 0
    while (steps && !end) {
      const step = steps.shift()
      if (!step) { ({ steps, end } = await (await call('GET', `jobs/${job.id}/steps?after=${after}&wait=25`)).json()); continue }
      const began = performance.now()
      lines = []
      let result: any
      try { result = { ok: true, value: await act(page, origin, job, step, save, encode) } } catch (error) { result = { ok: false, error: String(error) } }
      after = step.n
      const answer = await (await call('POST', `jobs/${job.id}/steps/${after}` + (steps.length ? '' : '?next=1&wait=25'), { ...result, ms: performance.now() - began, console: lines })).json()
      if (answer.cancel) return
      if (answer.steps) ({ steps, end } = answer)
    }
    if (end) await call('POST', `jobs/${job.id}/finish`, { ok: true })
  } finally {
    await context.close()
    server.close()
  }
}
async function upload(job: any, name: string, path: string) {
  const hash = createHash('sha256')
  for await (const part of createReadStream(path)) hash.update(part)
  const { status } = await call('PUT', `jobs/${job.id}/files/${name}`, readFileSync(path), { 'x-sha256': hash.digest('hex') })
  if (status !== 200) throw new Error('upload ' + status)
  const { size: bytes } = statSync(path)
  rmSync(path)
  return { name, bytes }
}
async function act(page: Page, origin: string, job: any, step: any, save: (page: Page, expression: string) => Promise<string>, encode: (page: Page, step: any) => Promise<string>) {
  switch (step.do) {
    case 'goto': await page.goto(origin + step.path); return
    case 'viewport': await page.setViewportSize(step); return
    case 'wait': await page.waitForFunction(step.expression, null, { timeout: step.timeoutMs }); return
    case 'eval': return page.evaluate(step.expression)
    case 'key': return page.keyboard[step.action as 'down' | 'up' | 'press'](step.code)
    case 'mouse': return step.action === 'move' ? page.mouse.move(step.x, step.y) : page.mouse[step.action as 'down' | 'up']({ button: step.button ?? 'left' })
    case 'shot': {
      const data = step.selector ? await page.locator(step.selector).screenshot() : await page.screenshot()
      writeFileSync(join(NODE_CACHE, part), data)
      return upload(job, step.name, join(NODE_CACHE, part))
    }
    case 'save': return upload(job, step.name, await save(page, step.expression))
    case 'encode': {
      const path = await encode(page, step)
      if (!step.stay) return upload(job, step.name, path)
      // The master stays on this machine's disk; only a small copy to look at goes home.
      const master = join(NODE_CACHE, '..', '..', 'film', step.name), small = join(NODE_CACHE, 'small.' + part)
      mkdirSync(join(master, '..'), { recursive: true })
      renameSync(path, master)
      execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-r', `${+step.fps}`, '-i', master, '-vf', 'scale=1920:-2:flags=lanczos',
        '-c:v', 'hevc_nvenc', '-preset', 'p6', '-tune', 'hq', '-profile:v', 'main10', '-pix_fmt', 'p010le', '-rc', 'vbr', '-b:v', '3500k', '-maxrate', '8000k', '-bufsize', '12000k', '-g', '48', '-f', 'hevc', small])
      return { ...await upload(job, step.name, small), master: statSync(master).size }
    }
    case 'stats': {
      const [gpuMemoryMB, gpuUtil, gpuTempC, gpuClockMHz, gpuPowerW] = execFileSync('nvidia-smi',
        ['--query-gpu=memory.used,utilization.gpu,temperature.gpu,clocks.gr,power.draw', '--format=csv,noheader,nounits']).toString().split(',').map(Number)
      return { gpuMemoryMB, gpuUtil, gpuTempC, gpuClockMHz, gpuPowerW }
    }
    case 'trace': {
      const browser = page.context().browser()!
      if (step.action === 'start') return browser.startTracing(page, { categories: step.categories })
      writeFileSync(join(NODE_CACHE, part), await browser.stopTracing())
      return upload(job, step.name, join(NODE_CACHE, part))
    }
    default: throw new Error('unknown step ' + step.do)
  }
}
// Kept for a person to open. Never unpacked or started here.
async function receive(job: any) {
  mkdirSync(join(NODE_CACHE, 'inbox'), { recursive: true })
  const [{ sha256 }] = job.files, target = join(NODE_CACHE, 'inbox', job.id + '.zip')
  const data = Buffer.from(await (await call('GET', 'files/' + sha256)).arrayBuffer())
  if (sha(data) !== sha256) throw new Error('hash')
  writeFileSync(target, data)
  await call('POST', `jobs/${job.id}/finish`, { ok: true })
}
const launch = async () => {
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--js-flags=--expose-gc', ...CHROME_ARGS.split(' ').filter(Boolean)], ignoreDefaultArgs: ['--use-angle=swiftshader-webgl'] })
  const page = await browser.newPage()
  const renderer: string = NODE_FAKE ?? await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2')!
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')!.UNMASKED_RENDERER_WEBGL)
  })
  await page.close()
  return { browser, renderer }
}
let { browser, renderer } = await launch()
console.log(name, renderer, browser.version())
for (let wait = 2; ;) {
  let response
  try { response = await call('POST', 'claim', { name, place, can: place ? ['web', 'encode'] : ['web', 'deliver'], renderer, chrome: browser.version(), wait: 25 }) }
  catch { await new Promise(go => setTimeout(go, 1000 * (wait = Math.min(30, wait * 2)))); continue } // the tunnel is down
  wait = 2
  if (response.status === 200) {
    const job = await response.json()
    console.log(new Date().toISOString(), job.id, job.title)
    const beat = setInterval(() => void call('POST', `jobs/${job.id}/heartbeat`, {}).catch(() => {}), job.leaseSeconds * 250)
    try { await (job.type === 'deliver' ? receive(job) : run(browser, job)) } catch (error) {
      console.error(error)
      await call('POST', `jobs/${job.id}/finish`, { ok: false, error: String(error) }).catch(() => {})
    } finally { clearInterval(beat) }
    if (!browser.isConnected()) ({ browser, renderer } = await launch())
  } else if (response.status !== 204) { console.error(response.status, await response.text()); break }
  if (once) break
}
await browser.close()
