import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import type { Setup } from '../../src/film/page.ts'
import type { Grade, Shot } from '../../src/film/shots.ts'
import { bundle, scratch } from '../node/bundle.ts'
import { batch, nodes, text, type BundleFile } from '../node/remote.ts'

export type Machine = 'colab' | 'pc'
export interface Film { files: BundleFile[]; on: Machine; grade(shot: Shot): Grade }

const page = 'tools/film/index.html'
export async function open(film: Film, on: Machine, grades: Record<string,Grade>) {
  // Exit code 3, as for every tool that needs a machine with a card.
  if (!(await nodes()).some(n => n.can.includes('web') && n.secondsAgo < 60 && !!n.place === (on === 'colab'))) {
    console.error(on === 'colab' ? 'No Colab machine is connected (tools/node/cloud/rent.sh up "T4 --high-mem" 2)' : 'The PC is offline')
    process.exit(3)
  }
  mkdirSync(scratch, { recursive: true })
  const built = mkdtempSync(join(scratch, 'film-'))
  process.once('exit', () => rmSync(built, { recursive: true, force: true }))
  film.files = await bundle(process.cwd(), page, built)
  film.on = on
  film.grade = shot => grades[shot.chapter] ?? {}
}

export const load = (film: Film, shot: Shot, setup: Omit<Setup,'grade'>) => [
  { do: 'goto', path: page },
  { do: 'wait', expression: text('typeof window.film === "function"'), timeoutMs: 30000 },
  { do: 'eval', expression: `window.film(${JSON.stringify(shot)},${JSON.stringify({ ...setup, grade: film.grade(shot) })}).catch(e => { throw Error(e.stack) })` },
]

export const run = (film: Film, title: string, size: { width: number; height: number }, steps: { do: string; [key: string]: unknown }[], seconds = 900) =>
  batch(title, film.files, { ...size, timeoutSeconds: seconds, ...(film.on === 'colab' && { anywhere: true }) }, steps)

export const json = <T>(path: string): T => JSON.parse(readFileSync(path, 'utf8'))
