// Job queue for a render node that comes and fetches its work. The server never connects to the node.
// 41890: protocol for the node (docs/渲染节点接口.md), reached through an SSH tunnel.
// 41891: submissions from this machine only.
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import { extname, join } from 'node:path'
import { pipeline } from 'node:stream/promises'

const home = process.env.NODE_HOME ?? '/tmp/dreamlands/node'
const [nodePort, localPort] = [41890, 41891].map(p => p + Number(process.env.NODE_SHIFT ?? 0))
const lease = Number(process.env.NODE_LEASE ?? 60)
// One page at the highest tier may take 3 GB of the client's 8 GB card, which also drives their screen.
// A rented machine decides by itself how many of its programs it starts.
const most = Number(process.env.NODE_JOBS ?? 2)
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2', '.opus': 'audio/ogg', '.glb': 'model/gltf-binary', '.hdr': 'image/vnd.radiance', '.zip': 'application/zip',
}
mkdirSync(join(home, 'blobs'), { recursive: true })
mkdirSync(join(home, 'jobs'), { recursive: true })

interface FileRef { path: string; sha256: string; bytes: number; type: string }
interface Step { n: number; do: string; [key: string]: unknown }
// What a node must be able to do beyond its kind of job: our own worker encodes, the client's keeps files.
const fits = (job: Job, can: string[]) => can.includes(job.type) &&
  job.steps.every(s => (s.do !== 'encode' || can.includes('encode')) && (!s.keep || can.includes('film')))
interface StepResult { ok: boolean; value?: unknown; error?: string; ms?: number; console?: { type: string; text: string }[] }
interface Job {
  id: string; type: 'web' | 'blender' | 'deliver'; title: string; timeoutSeconds: number; files: FileRef[]; options: Record<string, unknown>
  steps: Step[]; results: Map<number, StepResult>; closed: boolean
  status: 'queued' | 'running' | 'done' | 'failed' | 'cancelled'; error?: string; node?: string; started: number; beat: number; lost: number
}
interface NodeInfo { name: string; can: string[]; renderer: string; seen: number; place?: string; [key: string]: unknown }

const jobs = new Map<string, Job>()
const nodes = new Map<string, NodeInfo>()
const hashed = new Map<string, FileRef>()
let count = 0
const note = (id: string, text: string) => console.log(new Date().toISOString().slice(11, 23), id.slice(11, 15), text)
let waiting: (() => void)[] = []
const wake = () => { const all = waiting; waiting = []; for (const go of all) go() }

class Refusal extends Error { status: number; constructor(status: number, message: string) { super(message); this.status = status } }
const need = (condition: unknown, status: number, message: string) => { if (!condition) throw new Refusal(status, message) }

async function until<T>(seconds: number, look: () => T | undefined): Promise<T | undefined> {
  const end = Date.now() + Math.min(seconds, 55) * 1000
  for (;;) {
    const found = look()
    if (found !== undefined || Date.now() >= end) return found
    await new Promise<void>(go => { waiting.push(go); setTimeout(go, Math.min(end - Date.now(), 5000)) })
  }
}
async function body(request: IncomingMessage) {
  const parts: Buffer[] = []
  for await (const part of request) parts.push(part)
  return parts.length ? JSON.parse(Buffer.concat(parts).toString()) : {}
}
function send(response: ServerResponse, status: number, value?: unknown) {
  response.writeHead(status, { 'content-type': 'application/json' }).end(value === undefined ? '' : JSON.stringify(value))
}
function blob(path: string, source: string): FileRef {
  const { size, mtimeMs } = statSync(source), key = `${source}|${size}|${mtimeMs}`
  const known = hashed.get(key)
  if (known && existsSync(join(home, 'blobs', known.sha256))) return { ...known, path }
  const data = readFileSync(source), sha256 = createHash('sha256').update(data).digest('hex'), target = join(home, 'blobs', sha256)
  if (!existsSync(target)) { writeFileSync(target + '.part', data); renameSync(target + '.part', target) }
  const file = { path, sha256, bytes: size, type: types[extname(path)] ?? 'application/octet-stream' }
  hashed.set(key, file)
  return file
}
// A node that has gone silent gives its job back once; steps start again from the first.
// A second loss may be the job's own doing, so it is not handed out again.
function sweep() {
  const now = Date.now()
  for (const job of jobs.values()) {
    if (job.status !== 'running') continue
    if (now - job.started > job.timeoutSeconds * 1000) Object.assign(job, { status: 'failed', error: 'timeout' })
    else if (now - job.beat <= lease * 1000) continue
    // Someone here is steering an interactive job and cannot take its steps back.
    else if (job.options.interactive) Object.assign(job, { status: 'failed', error: 'node lost' })
    else if (job.lost++) Object.assign(job, { status: 'failed', error: 'node lost twice' })
    else { job.status = 'queued'; job.node = undefined; job.results.clear() }
    wake()
  }
}
setInterval(sweep, 5000)

async function forNode(request: IncomingMessage, response: ServerResponse) {
  // The custom header keeps web pages in an ordinary browser on the node out: it needs a preflight, which is never granted.
  need(request.headers['x-dream-node'] === '1', 403, 'header X-Dream-Node: 1 missing')
  const url = new URL(request.url!, 'http://node'), [, version, kind, id, part, last] = url.pathname.split('/')
  const verb = request.method + ' ' + kind
  need(version === 'v1', 404, 'unknown version')
  if (verb === 'GET hello') return send(response, 200, { protocol: 1, leaseSeconds: lease, time: new Date().toISOString() })
  if (verb === 'POST claim') {
    const { wait = 25, ...info } = await body(request)
    need(info.name && Array.isArray(info.can) && info.renderer, 400, 'name, can and renderer are required')
    need(!/swiftshader|llvmpipe|basic render/i.test(info.renderer), 409, 'software renderer: ' + info.renderer)
    const present = () => nodes.set(info.name, { ...info, seen: Date.now() })
    let gone = false
    response.on('close', () => { gone = true })
    present()
    note(' '.repeat(15), info.name + ' waits for work')
    // Two waiting nodes wake together: whoever looks first must have taken the job before the other looks.
    const take = (job?: Job) => job && Object.assign(job, { status: 'running', node: info.name, started: Date.now(), beat: Date.now() })
    const job = await until(wait, () => {
      if (gone) return null
      const all = [...jobs.values()]
      // A rented card only takes what says it may be drawn anywhere: frame times and defects of Direct3D show on the client's machine alone.
      if (info.place) return take(all.find(j => j.status === 'queued' && fits(j, info.can) && j.options.anywhere))
      const running = all.filter(j => j.status === 'running' && !nodes.get(j.node!)!.place)
      const next = all.find(j => j.status === 'queued' && fits(j, info.can))
      // Frame times are only worth something on a quiet card.
      const alone = running.some(j => j.options.benchmark) || next?.options.benchmark && running.length
      return running.length < most && !alone ? take(next) : undefined
    })
    if (gone) return
    present()
    if (!job) return send(response, 204)
    const { type, title, timeoutSeconds, files, options, steps } = job
    note(job.id, `claimed, ${files.length} files, ${files.reduce((n, f) => n + f.bytes, 0)} bytes`)
    return send(response, 200, { id: job.id, type, title, timeoutSeconds, leaseSeconds: lease, files, options, steps, end: job.closed && !steps.length })
  }
  if (verb === 'GET files') {
    need(/^[0-9a-f]{64}$/.test(id), 400, 'bad hash')
    const path = join(home, 'blobs', id)
    need(existsSync(path), 404, 'unknown file')
    const { size } = statSync(path), start = Number(/^bytes=(\d+)-$/.exec(request.headers.range ?? '')?.[1] ?? 0)
    need(start < size || !size, 416, 'range')
    response.writeHead(start ? 206 : 200, {
      'content-type': 'application/octet-stream', 'content-length': size - start, 'accept-ranges': 'bytes',
      ...(start && { 'content-range': `bytes ${start}-${size - 1}/${size}` }),
    })
    const began = performance.now()
    await pipeline(createReadStream(path, { start }), response)
    return note(' '.repeat(15), `file ${id.slice(0, 8)} from ${start}, ${size - start} bytes in ${Math.round(performance.now() - began)} ms`)
  }
  // Many files in one stream, each as 64 characters of hash, 8 bytes of length (big endian) and the content.
  if (verb === 'POST batch') {
    const { sha256 }: { sha256: string[] } = await body(request)
    need(sha256.length && sha256.every(h => /^[0-9a-f]{64}$/.test(h)), 400, 'bad hash')
    const paths = sha256.map(h => join(home, 'blobs', h))
    need(paths.every(p => existsSync(p)), 404, 'unknown file')
    const began = performance.now(), total = paths.reduce((n, p) => n + 72 + statSync(p).size, 0)
    response.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': total })
    await pipeline(async function* () {
      for (const [i, path] of paths.entries()) {
        const head = Buffer.alloc(72)
        head.write(sha256[i], 'latin1')
        head.writeBigUInt64BE(BigInt(statSync(path).size), 64)
        yield head
        yield* createReadStream(path)
      }
    }, response)
    return note(' '.repeat(15), `batch of ${paths.length} files, ${total} bytes in ${Math.round(performance.now() - began)} ms`)
  }
  need(kind === 'jobs', 404, 'unknown path')
  const job = jobs.get(id)
  need(job, 404, 'unknown job')
  need(job!.status === 'running' && job!.node === request.headers['x-node-name'], 409, 'job is no longer yours')
  const mine = job!
  mine.beat = nodes.get(mine.node!)!.seen = Date.now()
  const nextSteps = async (after: number) => {
    note(mine.id, 'asks for steps after ' + after)
    const found = await until(Number(url.searchParams.get('wait') ?? 25), () => {
      if (mine.status !== 'running') return { steps: [], end: true }
      const steps = mine.steps.filter(s => s.n > after)
      return steps.length || mine.closed ? { steps, end: mine.closed && !steps.length } : undefined
    })
    mine.beat = Date.now()
    return found ?? { steps: [], end: false }
  }
  if (request.method === 'GET' && part === 'steps') return send(response, 200, await nextSteps(Number(url.searchParams.get('after') ?? 0)))
  if (request.method === 'PUT' && part === 'files') {
    need(/^[a-z0-9][a-z0-9._-]{0,99}$/i.test(last ?? ''), 400, 'bad name')
    const folder = join(home, 'jobs', mine.id), hash = createHash('sha256')
    mkdirSync(folder, { recursive: true })
    await pipeline(request, async function* (parts) { for await (const p of parts) { hash.update(p); mine.beat = Date.now(); yield p } }, createWriteStream(join(folder, last + '.part')))
    need(hash.digest('hex') === request.headers['x-sha256'], 422, 'hash mismatch, send again')
    renameSync(join(folder, last + '.part'), join(folder, last))
    return send(response, 200, {})
  }
  if (request.method === 'POST' && (part === 'steps' || part === 'results')) {
    const began = performance.now(), sent = await body(request), late = Math.round(performance.now() - began)
    // One step at its own address, or several finished steps together as { results: [{ n, ok, … }] }.
    const results: (StepResult & { n: number })[] = part === 'results' ? sent.results : [{ ...sent, n: Number(last) }]
    need(results.length, 400, 'no results')
    for (const { n, ...result } of results) {
      mine.results.set(n, result)
      note(mine.id, `step ${n} ${result.ok ? 'ok' : result.error} ${Math.round(result.ms ?? 0)} ms, body ${late} ms after its headers`)
      if (!result.ok && !mine.options.interactive && mine.status === 'running') Object.assign(mine, { status: 'failed', error: `step ${n}: ${result.error}` })
    }
    wake()
    // ?next=1: the answer already carries what to do next, which saves a round trip per step.
    const more = url.searchParams.has('next') && mine.status === 'running' ? await nextSteps(results.at(-1)!.n) : {}
    return send(response, 200, { cancel: mine.status !== 'running', ...more })
  }
  if (request.method === 'POST' && part === 'heartbeat') return send(response, 200, { cancel: false })
  if (request.method === 'POST' && part === 'finish') {
    const { ok, error } = await body(request)
    Object.assign(mine, { status: ok ? 'done' : 'failed', error })
    wake()
    return send(response, 200, {})
  }
  throw new Refusal(404, 'unknown path')
}

async function forLocal(request: IncomingMessage, response: ServerResponse) {
  const url = new URL(request.url!, 'http://local'), [, kind, id, part, last] = url.pathname.split('/')
  const wait = Number(url.searchParams.get('wait') ?? 0)
  if (kind === 'nodes') return send(response, 200, [...nodes.values()].filter(n => Date.now() - n.seen < 600_000).map(n => ({ ...n, secondsAgo: Math.round((Date.now() - n.seen) / 1000) })))
  if (kind === 'submit') {
    const { type, title, timeoutSeconds = 900, files, options = {}, steps = [], open = false } = await body(request)
    const job: Job = {
      id: `${new Date().toISOString().slice(0, 10)}-${String(++count).padStart(4, '0')}-${process.pid}`, type, title, timeoutSeconds, options: { ...options, interactive: open },
      files: files.map((f: { path: string; source: string; type?: string }) => ({ ...blob(f.path, f.source), ...(f.type && { type: f.type }) })),
      steps: steps.map((s: object, i: number) => ({ n: i + 1, ...s })), results: new Map(), closed: !open, status: 'queued', started: 0, beat: 0, lost: 0,
    }
    jobs.set(job.id, job)
    note(job.id, 'submitted: ' + title)
    wake()
    return send(response, 200, { id: job.id, folder: join(home, 'jobs', job.id) })
  }
  const job = jobs.get(id)
  need(kind === 'jobs' && job, 404, 'unknown')
  const it = job!
  if (request.method === 'POST' && part === 'steps') {
    const { steps = [], end = false } = await body(request)
    const first = it.steps.length + 1
    steps.forEach((s: object, i: number) => it.steps.push({ n: first + i, ...s } as Step))
    if (end) it.closed = true
    wake()
    return send(response, 200, { first })
  }
  if (request.method === 'POST' && part === 'cancel') { it.status = 'cancelled'; wake(); return send(response, 200, {}) }
  if (part === 'steps') return send(response, 200, await until(wait, () => it.results.get(Number(last)) ?? (['queued', 'running'].includes(it.status) ? undefined : { ok: false, error: it.error ?? it.status })) ?? null)
  await until(wait, () => ['queued', 'running'].includes(it.status) ? undefined : true)
  const { status, error, node, title } = it
  return send(response, 200, { id, title, status, error, node, folder: join(home, 'jobs', id), results: Object.fromEntries(it.results) })
}

for (const [port, handle] of [[nodePort, forNode], [localPort, forLocal]] as const) {
  const server = createServer((request, response) => {
    handle(request, response).catch(error => {
      if (!(error instanceof Refusal)) console.error(error)
      if (response.headersSent) response.destroy()
      else send(response, error instanceof Refusal ? error.status : 500, { error: String(error.message) })
    })
  })
  server.requestTimeout = 0
  server.listen(port, '127.0.0.1')
}
console.log(`node protocol on 127.0.0.1:${nodePort}, submissions on 127.0.0.1:${localPort}, files in ${home}`)
