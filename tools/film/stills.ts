import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { Shot } from '../../src/film/shots.ts'
import { ffmpeg } from './ffmpeg.ts'
import { load, run, type Film } from './jobs.ts'

export async function stills(film: Film, shots: Shot[], times: number[],
  size: { width: number; height: number }, out: string, sheet: boolean) {
  mkdirSync(out, { recursive: true })
  const names: string[] = []
  for (let at = 0; at < shots.length; at += 6) {
    const take = shots.slice(at, at + 6)
    const steps = take.flatMap(shot => [
      ...load(film, shot, {}),
      ...times.map((t, i) => ({ do: 'save', name: `${shot.id}-${i}.png`, expression: `window.still(${t * shot.seconds})` })),
    ])
    const job = await run(film, 'Film stills ' + take.map(s => s.id).join(' '), size, steps)
    for (const shot of take) for (const [i, t] of times.entries()) {
      const name = `${shot.id}-${i}.png`
      names.push(`file '${name}'`)
      copyFileSync(join(job.folder, name), join(out, name))
      console.log(`${join(out, name)}  ${(t * shot.seconds).toFixed(2)}s`)
    }
  }
  if (!sheet) return
  const list = join(out, 'sheet.txt')
  writeFileSync(list, [...names, names.at(-1)].join('\n') + '\n')
  for (let i = 0; i < names.length; i += 48) {
    const count = Math.min(names.length - i, 48)
    await ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-vf',
      `select='between(n,${i},${i + count - 1})',scale=320:-2,tile=4x${Math.ceil(count / 4)}:nb_frames=${count}:padding=4:margin=4`,
      '-frames:v', '1', join(out, `sheet-${1 + i / 48}.png`)])
    console.log(join(out, `sheet-${1 + i / 48}.png`))
  }
}
