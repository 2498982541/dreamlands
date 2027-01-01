import type { Resources } from '../render/resources.ts'
import type { EventBus } from './events.ts'
import type { FrameId, Pose } from './frames.ts'

export interface Anchor { frame: FrameId; site: string; name: string }

// Match the exit basis to the next entry basis at a frame crossing. Forward is the unit tangent.
export interface Segment {
  frame: FrameId
  entry: Pose
  exit: Pose
  length: number
  sample(metres: number): Pose // 0..length in this frame
}
export interface RouteDef {
  id: string
  from: Anchor
  to: Anchor
  segments: readonly Segment[]
  reversible: boolean
  mode: 'walk' | 'aboard' | 'flying' | 'carried' | 'dive'
  preload: readonly string[]
  canEnter?(rt: RouteRuntime): boolean
  attach?(rt: RouteRuntime): () => void
}
export interface RouteRuntime extends Residence {
  events: EventBus
  progress: number // 0 at from, 1 at to
  reverse: boolean
}

export interface Residence {
  gpu?: Resources
  pin(site: string): () => void
  collisionReady(site: string): boolean
}

// Pin on request. Activation can wait across frames or resume a saved crossing.
export abstract class RouteSession<R extends RouteDef> implements RouteRuntime {
  abstract get progress(): number
  route: R
  reverse: boolean
  events: EventBus
  active = false
  resuming = false
  private residence: Residence
  private ends: string[]
  private releases: (() => void)[]
  private detach?: () => void

  constructor(route: R,reverse: boolean,residence: Residence,events: EventBus) {
    if (reverse && !route.reversible) throw new Error('One-way route '+route.id)
    this.route = route
    this.reverse = reverse
    this.events = events
    this.residence = residence
    this.ends = [...new Set([route.from.site,route.to.site,...route.preload])]
    this.releases = this.ends.map(id => residence.pin(id))
  }

  get gpu() { return this.residence.gpu }
  collisionReady(id: string) { return this.residence.collisionReady(id) }
  pin(id: string) { return this.residence.pin(id) }

  open() {
    if (!this.resuming && this.route.canEnter?.(this)===false) return false
    for (let i=0; i<this.ends.length; i++) if (!this.collisionReady(this.ends[i])) return false
    this.active = true
    this.detach = this.route.attach?.(this)
    if (!this.resuming) this.events.emit('event',{ site:this.route.id,name:'departure' })
    return true
  }

  release() {
    this.detach?.()
    for (const unpin of this.releases) unpin()
    this.events.emit('event',{ site:this.route.id,name:'release' })
  }
}

export function routeLength(route: RouteDef) {
  return route.segments.reduce((length, segment) => length + segment.length, 0)
}

export function sampleRoute(route: RouteDef, metres: number) {
  let start = 0
  for (const segment of route.segments) {
    const end = start + segment.length
    if (metres <= end)
      return { frame: segment.frame, ...segment.sample(metres === end ? segment.length : metres - start) }
    start = end
  }
  throw new RangeError(route.id)
}
