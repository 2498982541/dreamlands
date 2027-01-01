import coast from '../../content/world/coast.json' with { type:'json' }
import relief from '../../content/world/relief.json' with { type:'json' }
import waters from '../../content/world/waters.json' with { type:'json' }
import { chartData } from './world.ts'

export const surface = chartData(coast,relief,waters)
