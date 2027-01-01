import { every, struck } from '../../audio/scene.ts'
import type { SiteRuntime } from '../../core/site.ts'

// C, then A, as in the music of the Skai.
export const evening=(rt:SiteRuntime)=>struck(rt,'ulthar-bell',({x,z,hour,t})=>{
  const beat=every(t,4)
  return [{beat,take:beat%4,gain:hour>18.4 && hour<19.6 ? 2*Math.min(1,(26/Math.hypot(x+53,z-37))**.8) : 0}]
})
