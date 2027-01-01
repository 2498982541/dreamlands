import { respond } from '../../audio/scene.ts'
import type { EventBus } from '../../core/events.ts'

export const herald=(events:EventBus)=>respond(events,{'daemon-trumpet':.8,'ethereal-fanfare':.8,'throne-drum':.8})
