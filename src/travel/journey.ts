import { docks } from '../terrain/decks.ts'
import { Deck } from '../vehicles/deck.ts'
import { MathUtils, Vector3 } from 'three'
import type { EventBus } from '../core/events.ts'
import { RouteSession, type Residence } from '../core/routes.ts'
import { frames } from '../core/frames.ts'
import type { Passage, Curve } from '../routes/path.ts'

export function turn(delta: number) {
  return Math.atan2(Math.sin(delta),Math.cos(delta))
}

export class Journey extends RouteSession<Passage> {
  deck?: Deck
  heading = 0
  direction = new Vector3()
  position = new Vector3()
  index = 0
  distance: number
  speed = 0
  wind = 0
  gravity = 0
  light = 0

  constructor(route: Passage,reverse: boolean,residence: Residence,events: EventBus) {
    super(route,reverse,residence,events)
    if(route.id==='celephais-serannian') this.deck=new Deck()
    this.distance = reverse ? route.length : 0
    this.sample()
  }

  get segment(): Curve { return this.route.segments[this.index] }
  get progress() { return this.distance/this.route.length }
  get fraction() { return (this.distance-this.segment.start)/this.segment.length }

  depart() {
    this.cues(this.distance+(this.reverse ? .01 : -.01))
  }

  private cues(previous: number) {
    const parts = this.route.segments
    for (let i=0; i<parts.length; i++) {
      const part = parts[i]
      for (let k=0; k<part.cues.length; k++) {
        const cue = part.cues[k]
        const name = cue[1], at = part.start+part.length*cue[0]
        if (this.reverse ? previous>at && at>=this.distance : previous<at && at<=this.distance) {
          this.events.emit('sound',{ site:this.route.id,name })
          this.events.emit('event',{ site:this.route.id,name:'wind:'+name })
        }
      }
    }
  }

  sample() {
    const parts = this.route.segments
    this.index = 0
    while (this.index+1<parts.length && parts[this.index+1].start<=this.distance) this.index++
    const part = this.segment
    part.at(this.distance-part.start,this.position,this.direction)
    if (this.reverse) this.direction.negate()
    const { x,z } = this.direction
    if (x*x+z*z>.01 || this.distance===0 || this.distance===this.route.length) {
      // Turn in open water outside the moles. Both quays require the same yaw on return.
      const astern = this.reverse && this.deck ? 1-MathUtils.smoothstep(this.route.length-this.distance,45,155)*
        MathUtils.smoothstep(this.distance,235,435) : 0
      let bearing = Math.atan2(-x,-z)+Math.PI*astern
      if (this.route.id==='black-galley' && this.distance<90) {
        const quay=docks.get(this.route.from.site)!.yaw
        bearing=quay+turn(bearing-quay)*MathUtils.smoothstep(this.distance,26,90)
      }
      const angle = turn(bearing-this.heading)
      this.heading += this.active ? MathUtils.clamp(angle,-.035,.035) : angle
    }
    this.wind = .05
    for (let i=0; i<=this.index; i++) {
      const section = parts[i]
      for (let j=0; j<section.cues.length; j++) {
        const c = section.cues[j]
        if (this.distance>=section.start+section.length*c[0]) this.wind = c[2]
      }
    }
    this.light = this.index
    this.gravity = frames[part.frame].gravity
    for (let i=1; i<parts.length; i++) {
      const d = this.distance-parts[i].start
      if (Math.abs(d)>40) continue
      const t = MathUtils.smoothstep(d,-40,40)
      this.light = i-1+t
      this.gravity = MathUtils.lerp(frames[parts[i-1].frame].gravity,frames[parts[i].frame].gravity,t)
    }
  }

  advance(dt: number,forward: number,run: boolean) {
    const route = this.route
    const input = route.mode==='walk' ? forward*(run ? 7.8/3.2 : 1) : 1
    const target = input*this.segment.speed(this.fraction)
    const pull = -this.direction.y*this.gravity
    this.speed += MathUtils.clamp(target-this.speed,dt*(-14+pull),dt*(14+pull))
    const old = this.distance
    this.distance = MathUtils.clamp(old+(this.reverse ? -1 : 1)*this.speed*dt,0,route.length)
    this.sample()
    this.cues(old)
    return this.distance===0 && this.distance<old || this.distance===route.length && this.distance>old
  }
}
