import { spawnSync } from 'node:child_process'
import { heavy } from '../heavy.ts'

export async function ffmpeg(args: string[]) {
  using _slot = await heavy()
  const run = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-y',
    '-threads', '2', '-filter_threads', '1', '-filter_complex_threads', '1', ...args], { stdio: 'inherit' })
  if (run.error) throw run.error
  if (run.status !== 0) throw Error('ffmpeg exited ' + run.status)
}
