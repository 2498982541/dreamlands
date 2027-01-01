import { copyFileSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { Shot } from '../../src/film/shots.ts'
import { ffmpeg } from './ffmpeg.ts'
import { load, run, type Film } from './jobs.ts'

/** A piece of music from its shot until the next entry begins. No stems is silence. */
export interface Cue { at: string; theme?: string; stems?: Record<string, number>; from?: number; fadeIn?: number; fadeOut?: number }

// The music of the whole film, laid out on the order of the shot list.
async function score(all: Shot[], cues: Cue[], starts: number[], length: number, to: string) {
  const inputs: string[] = [], graph: string[] = [], parts: string[] = []
  let n = 0
  for (const [c, cue] of cues.entries()) {
    const start = (shot?: string) => {
      const i = all.findIndex(s => s.id === shot)
      if (i < 0) throw Error('music.json: no shot ' + shot)
      return starts[i]
    }
    const begin = start(cue.at), span = (cues[c + 1] ? start(cues[c + 1].at) : length) - begin
    if (span <= 0) throw Error('music.json: entries must follow the film')
    const stems = Object.entries(cue.stems ?? {}).map(([stem, gain]) => {
      inputs.push('-stream_loop', '-1', '-i', resolve(`build/assets/audio/music/${cue.theme}/${stem}.opus`))
      const from = cue.from ?? 0
      graph.push(`[${n}:a]atrim=${from}:${from + span},asetpts=PTS-STARTPTS,volume=${gain}[s${n}]`)
      return `[s${n++}]`
    })
    if (!stems.length) continue
    const fadeIn = cue.fadeIn ?? 1, fadeOut = cue.fadeOut ?? 2
    graph.push(`${stems.join('')}amix=inputs=${stems.length}:normalize=0,afade=t=in:d=${fadeIn},` +
      `afade=t=out:st=${span - fadeOut}:d=${fadeOut},adelay=delays=${Math.round(begin * 1000)}:all=1[c${c}]`)
    parts.push(`[c${c}]`)
  }
  if (!parts.length) graph.push(`anullsrc=r=48000:cl=stereo,atrim=0:${length}[out]`)
  else graph.push(`${parts.join('')}amix=inputs=${parts.length}:normalize=0:duration=longest,apad,atrim=0:${length}[out]`)
  const script = to + '.filter'
  writeFileSync(script, graph.join(';'))
  await ffmpeg([...inputs, '-filter_complex_script', script, '-map', '[out]', '-ar', '48000', '-ac', '2', to])
}

export async function animatic(film: Film, all: Shot[], shots: Shot[], cues: Cue[], fps: number, out: string) {
  mkdirSync(out, { recursive: true })
  const size = { width: 640, height: 360 }
  const jobs: Shot[][] = []
  // Jobs of about a minute of film, so that a lost machine costs little.
  for (const shot of shots) {
    const last = jobs.at(-1)
    if (last && last.reduce((n, s) => n + s.seconds, shot.seconds) <= 60) last.push(shot)
    else jobs.push([shot])
  }
  for (const take of jobs) {
    const job = await run(film, 'Film animatic ' + take.map(s => s.id).join(' '), size, take.flatMap(shot => [
      ...load(film, shot, { label: shot.id }),
      { do: 'save', name: shot.id + '.ivf', expression: `window.clip(${fps})` },
    ]), 1800)
    for (const shot of take) {
      copyFileSync(join(job.folder, shot.id + '.ivf'), join(out, shot.id + '.ivf'))
      console.log(join(out, shot.id + '.ivf'))
    }
  }
  const starts: number[] = []
  let length = 0
  for (const shot of all) { starts.push(length); length += Math.round(shot.seconds * fps) / fps }
  const music = join(out, 'music.wav'), list = join(out, 'list.txt'), film4 = join(out, 'animatic.mp4')
  await score(all, cues, starts, length, music)
  writeFileSync(list, shots.map(s => `file '${s.id}.ivf'`).join('\n') + '\n')
  // The stretch of the score under each chosen shot, in the order chosen.
  const cuts = shots.map((s, i) => {
    const at = starts[all.indexOf(s)]
    return `[1:a]atrim=${at}:${at + Math.round(s.seconds * fps) / fps},asetpts=PTS-STARTPTS[a${i}]`
  })
  const script = join(out, 'cut.filter')
  writeFileSync(script, [...cuts, shots.map((_, i) => `[a${i}]`).join('') + `concat=n=${shots.length}:v=0:a=1[a]`].join(';'))
  await ffmpeg(['-f', 'concat', '-safe', '0', '-i', list, '-i', music, '-filter_complex_script', script,
    '-map', '0:v', '-map', '[a]', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-c:a', 'aac', '-b:a', '192k', '-shortest', film4])
  rmSync(music)
  console.log(film4)
}
