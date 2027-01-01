import { MathUtils } from 'three'
import type { SiteRuntime } from '../../core/site.ts'
import { door, flight, offset, stair } from '../../routes/threshold/way.ts'
import { gone } from '../enchanted-wood/ink.ts'

const behind=7, whole=-99

// Walking down, the steps close behind the walker's heels are no longer there.
// The ramp stays, and whoever turns and climbs finds each step again in time.
export function attachDescent({events}: SiteRuntime) {
  let last=NaN, lastFlight='', since=0
  const off=events.on('tick',({seconds})=> {
    const sim=window.dreamlands?.game?.sim
    if (!sim) return
    since+=seconds
    const t=sim.frame==='surface' ? 1 : 0
    if (!t && sim.frame!=='threshold') return
    const x=sim.position.x-t*offset.x, y=sim.position.y-t*offset.y, z=sim.position.z-t*offset.z
    const lower=z>=door+3
    const run=lower ? stair : flight, spot=run.nearest(x,z), key=lower ? 'y' : 'x', other=lower ? 'x' : 'y'
    const on=Math.abs(spot.side)<run.half+2 && Math.abs(spot.height-y)<3 && z>20
    gone.value[other]=whole
    if (!on || !t && Math.hypot(x,z-300)<17) { gone.value[key]=Math.max(whole,gone.value[key]-60*seconds); last=NaN; since=0; return }
    if (lastFlight!==key) last=spot.s
    lastFlight=key
    // The walker moves in fixed steps and frames come faster: measure from one step to the next.
    if (spot.s===last) return
    const v=(spot.s-last)/Math.max(since,1e-3)
    if (v>.4) gone.value[key]=MathUtils.damp(Math.max(gone.value[key],-4),spot.s-behind,5,since)
    else if (v<-.4) gone.value[key]=Math.max(whole,Math.min(gone.value[key],spot.s-behind)-34*since)
    last=spot.s
    since=0
  })
  return ()=> { off(); gone.value.set(whole,whole) }
}
