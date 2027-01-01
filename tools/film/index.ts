import { parseArgs } from 'node:util'
import { resolve } from 'node:path'
import type { Grade, Shot } from '../../src/film/shots.ts'
import { animatic, type Cue } from './animatic.ts'
import { json, open, type Film, type Machine } from './jobs.ts'
import { render } from './render.ts'
import { stills } from './stills.ts'

const usage = `pnpm film stills <ids|all> [--at 0,.5,1] [--size 1280x720] [--sheet]
pnpm film animatic <ids|all> [--fps 12]
pnpm film render <ids|all> [--samples 16] [--jobs 1] [--piece 240] [--force]
everywhere: [--on colab|pc] [--shots content/film/shots.json] [--out build/film/<command>]`
const { positionals: [command, ...ids], values } = parseArgs({
  allowPositionals: true,
  options: {
    at: { type: 'string', default: '.5' }, size: { type: 'string' }, sheet: { type: 'boolean', default: false },
    fps: { type: 'string', default: '12' }, samples: { type: 'string', default: '16' }, lod: { type: 'string', default: '3' },
    piece: { type: 'string', default: '240' }, bitrate: { type: 'string', default: '100' }, jobs: { type: 'string', default: '1' },
    force: { type: 'boolean', default: false }, on: { type: 'string', default: 'colab' },
    out: { type: 'string' }, shots: { type: 'string', default: 'content/film/shots.json' },
  },
})
if (!['stills', 'animatic', 'render'].includes(command) || !ids.length || !['colab', 'pc'].includes(values.on)) throw Error(usage)
const all = json<Shot[]>(values.shots)
if (new Set(all.map(s => s.id)).size !== all.length ||
    all.some(s => !/^[a-z0-9][a-z0-9_-]{0,59}$/i.test(s.id) || !(s.seconds > 0))) throw Error('Invalid or duplicate shot')
const shots = ids[0] === 'all' ? all : ids.flatMap(id => id.split(',')).map(id => {
  const shot = all.find(s => s.id === id)
  if (!shot) throw Error('Unknown shot ' + id)
  return shot
})
const size = (fallback: string) => {
  const [width, height] = (values.size ?? fallback).split('x').map(Number)
  if (![width, height].every(n => n > 0 && n % 2 === 0)) throw Error('Invalid --size')
  return { width, height }
}
const times = values.at.split(',').map(Number).sort((a, b) => a - b)
if (times.some(t => !(t >= 0 && t <= 1))) throw Error('--at takes fractions from 0 to 1')
const out = resolve(values.out ?? 'build/film/' + command)
const film = {} as Film
await open(film, values.on as Machine, json<Record<string, Grade>>('content/film/grades.json'))
if (command === 'stills') await stills(film, shots, times, size('1280x720'), out, values.sheet)
else if (command === 'animatic') await animatic(film, all, shots, json<Cue[]>('content/film/music.json'), Number(values.fps), out)
else await render(film, shots, { ...size('3840x2160'), samples: Number(values.samples), lod: Number(values.lod),
  piece: Number(values.piece), bitrate: Number(values.bitrate) * 1e6, jobs: Number(values.jobs) }, out, values.force)
