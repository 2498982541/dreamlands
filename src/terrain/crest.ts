import relief from '../../content/world/relief.json' with { type: 'json' }
import { chartX, chartZ, mix } from './field.ts'

const { nightfall } = relief
export function crest(x: number) {
  let i = 0
  while (i + 6 < nightfall.length && chartX(nightfall[i + 3]) < x) i += 3
  const t = (x - chartX(nightfall[i])) / (16 * (nightfall[i + 3] - nightfall[i]))
  return chartZ(mix(nightfall[i + 1], nightfall[i + 4], t))
}
