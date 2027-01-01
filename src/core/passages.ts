import type { View } from './site.ts'

export interface PassageSource {
  id: string
  owner: string // location id or route:<id>
  source: string
  tone: string
  lines: readonly { en: string; zh: string }[]
  trigger: { on: 'enter'; anchor: string; radius: number }
    | { on: 'seen'; view: string }
    | { on: 'route'; at: number } // fraction from route start
}

export interface Recording {
  audio: string
  seconds: number
  cues: readonly number[]
}
export type BakedPassage = Omit<PassageSource, 'trigger'> & Recording & {
  trigger: Exclude<PassageSource['trigger'], { on: 'seen' }>
    | { on: 'seen'; view: string; target: string; minShare: number }
}

export function bakePassage(source: PassageSource, recording: Recording, views: readonly View[]): BakedPassage {
  const { trigger, lines, id } = source
  const { cues, seconds } = recording
  if (cues.length !== lines.length || cues.some((c, i) => c < 0 || c >= seconds || (i && c <= cues[i-1])))
    throw new Error('Invalid cues for ' + id)
  if (trigger.on !== 'seen') return { ...source, ...recording, trigger }

  const reveal = views.find(v => v.name === trigger.view)?.reveal
  if (!reveal || !(reveal.minShare > 0 && reveal.minShare <= 1)) throw new Error('Missing reveal for ' + id)
  return { ...source, ...recording, trigger: { ...trigger, ...reveal } }
}
