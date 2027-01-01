import { createHash } from 'node:crypto'
import { copyFileSync, createReadStream, createWriteStream, existsSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import type { Shot } from '../../src/film/shots.ts'
import { json, load, run, type Film, type Machine } from './jobs.ts'

export interface Settings { width: number; height: number; samples: number; lod: number; piece: number; bitrate: number; jobs: number }
interface Part { from: number; to: number; sha256?: string; bytes: number; hash: string; seconds: number; memory: number; gpuMB?: number; node: string }
export interface Ledger { key: string; on: Machine; chapter: number; frames: number; parts: Part[] }

const fps = 24
const sha = (value: string) => createHash('sha256').update(value).digest('hex')

export async function render(film: Film, shots: Shot[], settings: Settings, out: string, force: boolean) {
  mkdirSync(out, { recursive: true })
  const { width, height, samples, lod, piece, bitrate } = settings
  const ledgers = () => readdirSync(out).filter(f => f.endsWith('.json')).map(f => [f.slice(0, -5), json<Ledger>(join(out, f))] as const)
  // The two machines do not draw to the last bit alike, so a chapter stays on one.
  for (const shot of shots) {
    const other = ledgers().find(([id, l]) => l.chapter === shot.chapter && l.on !== film.on && !shots.some(s => s.id === id))
    if (other && !force) throw Error(`${shot.id}: chapter ${shot.chapter} is being rendered on ${other[1].on} (${other[0]}); --force to mix`)
  }
  const todo: (() => Promise<void>)[] = []
  for (const shot of shots) {
    const frames = Math.round(shot.seconds * fps), path = join(out, shot.id + '.json')
    const key = sha(JSON.stringify([shot, film.grade(shot), width, height, samples, lod, piece, bitrate, film.on]))
    let ledger: Ledger = existsSync(path) ? json(path) : { key, on: film.on, chapter: shot.chapter, frames, parts: [] }
    const whole = join(out, shot.id + '.hevc')
    if (ledger.key !== key || force) {
      ledger = { key, on: film.on, chapter: shot.chapter, frames, parts: [] }
      rmSync(whole, { force: true })
    }
    const file = (from: number) => `${shot.id}-${String(from).padStart(5, '0')}.hevc`
    const assemble = async () => {
      if (ledger.on !== 'colab' || ledger.parts.reduce((n, p) => n + p.to - p.from, 0) !== frames || existsSync(whole)) return
      // Annex B streams that each begin with a key frame follow one another as one stream.
      const stream = createWriteStream(whole + '.part')
      for (const part of ledger.parts.toSorted((a, b) => a.from - b.from))
        await pipeline(createReadStream(join(out, file(part.from))), stream, { end: false })
      await new Promise(done => stream.end(done))
      renameSync(whole + '.part', whole)
      for (const part of ledger.parts) rmSync(join(out, file(part.from)))
      console.log(whole)
    }
    for (let from = 0; from < frames; from += piece) {
      const to = Math.min(frames, from + piece)
      if (ledger.parts.some(p => p.from === from) && (ledger.on === 'pc' || existsSync(whole) || existsSync(join(out, file(from))))) continue
      ledger.parts = ledger.parts.filter(p => p.from !== from)
      todo.push(async () => {
        const name = file(from)
        const stills = [frames >> 1].filter(i => i >= from && i < to)
        const encode = film.on === 'colab' ?
          [{ do: 'encode', name, expression: `(url) => window.render(${from},${to},url)`, width, height, fps, bitrate, stay: true }] :
          Array.from({ length: Math.ceil((to - from) / 48) }, (_, k) => ({ do: 'save', name, keep: true, append: true,
            last: from + 48 * (k + 1) >= to, expression: `window.render(${from + 48 * k},${Math.min(to, from + 48 * (k + 1))})` }))
        const steps = [
          ...load(film, shot, { final: true, lod, samples }), ...encode,
          ...stills.map(i => ({ do: 'save', name: `${shot.id}-f${i}.jpg`, expression: `window.kept(${i})` })),
          { do: 'eval', expression: 'window.report()' }, { do: 'stats' },
        ]
        const began = Date.now()
        const job = await run(film, `Film render ${shot.id} ${from}-${to}`, { width, height }, steps, 3 * 3600)
        console.log(job.results.map((r, i) => `step ${i + 1} ${(r.ms / 1000).toFixed(1)}s`).join(' '))
        for (const i of stills) copyFileSync(join(job.folder, `${shot.id}-f${i}.jpg`), join(out, `${shot.id}-f${i}.jpg`))
        const report = job.results.at(-2)!.value as { hashes: string[]; times: number[]; memory: number }
        const made = job.results[2 + encode.length].value as { bytes: number; sha256?: string }
        // The queue's copy goes at once: the whole film is some gigabytes.
        if (film.on === 'colab') renameSync(join(job.folder, name), join(out, name))
        const part: Part = { from, to, sha256: made.sha256, bytes: made.bytes, hash: sha(report.hashes.join('')),
          seconds: report.times.reduce((a, b) => a + b, 0) / report.times.length, memory: report.memory,
          gpuMB: (job.results.at(-1)!.value as { gpuMemoryMB?: number } | undefined)?.gpuMemoryMB, node: job.node }
        ledger.parts.push(part)
        writeFileSync(path, JSON.stringify(ledger, null, 1))
        console.log(`${shot.id} ${from}-${to} on ${part.node}: ${part.seconds.toFixed(2)} s/frame, job ${((Date.now() - began) / 1000).toFixed(0)} s, ` +
          `${(part.bytes / 1e6).toFixed(0)} MB, ${(part.memory / 1e9).toFixed(2)} GB tracked, ${part.gpuMB ?? '?'} MB on the card, pictures ${part.hash.slice(0, 12)}`)
        await assemble()
      })
    }
    await assemble()
  }
  const failed: unknown[] = []
  await Promise.all(Array.from({ length: settings.jobs }, async () => {
    while (todo.length) try { await todo.shift()!() } catch (error) { failed.push(error); console.error(String(error)) }
  }))
  if (failed.length) throw new Error(`${failed.length} shots failed`)
}
