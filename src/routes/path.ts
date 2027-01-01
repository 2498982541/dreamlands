import { Vector3 } from 'three'
import type { FrameId, Pose, Vec3 } from '../core/frames.ts'
import type { Terrain } from '../terrain/index.ts'
import type { RouteDef, Segment } from '../core/routes.ts'

export type Cue = [fraction: number, sound: string, wind: number]
type Profile = [fraction: number, metresPerSecond: number][]
export interface Leg {
  frame: FrameId
  points: Vec3[]
  speeds: Profile
  cues: Cue[]
}

export function leg(frame: FrameId, points: Vec3[], speeds: Profile, ...cues: Cue[]): Leg {
  return { frame,points,speeds,cues }
}

export function plus([x,y,z]: Vec3, dx: number, dy: number, dz: number): Vec3 {
  return [x+dx,y+dy,z+dz]
}

// The frames have parallel axes. Unfold them before fitting the tangents, then
// translate each piece home. A straight section on either side hides the seam.
class Span {
  a: Vector3
  b: Vector3
  m: Vector3
  n: Vector3
  arc = new Float64Array(129)
  length = 0

  constructor(a: Vector3,b: Vector3, start: Vector3,end: Vector3) {
    this.a = a
    this.b = b
    this.m = start.clone().multiplyScalar(a.distanceTo(b))
    this.n = end.clone().multiplyScalar(a.distanceTo(b))
    const p = new Vector3(), prev = a.clone()
    for (let i=1; i<this.arc.length; i++) {
      this.evaluate(i/128,p)
      this.length += p.distanceTo(prev)
      this.arc[i] = this.length
      prev.copy(p)
    }
  }

  evaluate(t: number,p: Vector3,dir?: Vector3) {
    const s = 1-t
    p.copy(this.a).multiplyScalar(s*s*(1+2*t)).addScaledVector(this.b,t*t*(1+2*s))
      .addScaledVector(this.m,t*s*s).addScaledVector(this.n,-s*t*t)
    if (dir) dir.subVectors(this.b,this.a).multiplyScalar(6*t*s)
      .addScaledVector(this.m,s*(1-3*t)).addScaledVector(this.n,t*(3*t-2)).normalize()
  }

  at(distance: number,p: Vector3,dir: Vector3) {
    let low = 0, high = 128
    while (high-low>1) {
      const m = (high+low)>>1
      if (distance>this.arc[m]) low = m
      else high = m
    }
    this.evaluate((low+(distance-this.arc[low])/(this.arc[high]-this.arc[low]))/128,p,dir)
  }
}

export class Curve implements Segment {
  frame: FrameId
  speeds: Profile
  cues: Cue[]
  spans: Span[] = []
  length = 0
  start: number
  offset: Vector3
  entry: Pose
  exit: Pose

  constructor(source: Leg, start: number, previous?: Curve, next?: Leg) {
    this.start = start
    this.frame = source.frame
    this.cues = source.cues
    this.speeds = source.speeds
    const points = source.points.map(v => new Vector3(...v))
    this.offset = previous ? previous.offset.clone().add(new Vector3(...previous.exit.position)).sub(points[0]) : new Vector3()
    const directions = points.slice(1).map((p,i) => p.clone().sub(points[i]).normalize())
    directions.unshift(previous ? new Vector3(...previous.exit.forward) : directions[0])
    directions.push(next ? new Vector3(...next.points[1]).sub(new Vector3(...next.points[0])).normalize() : directions.at(-1)!)
    const tangents = points.map((_,i) => directions[i].clone().add(directions[i+1]).normalize())
    if (previous) tangents[0].copy(directions[0])
    for (let i=1; i<points.length; i++) {
      const span = new Span(points[i-1],points[i],tangents[i-1],tangents[i])
      this.spans.push(span)
      this.length += span.length
    }
    this.entry = this.sample(0)
    this.exit = this.sample(this.length)
  }

  at(metres: number,p: Vector3,dir: Vector3) {
    for (let i=0; i<this.spans.length; i++) {
      const span = this.spans[i]
      if (metres<=span.length || i===this.spans.length-1) return span.at(metres,p,dir)
      metres -= span.length
    }
  }

  sample(metres: number): Pose {
    const p = new Vector3(), d = new Vector3()
    this.at(metres,p,d)
    return { position:p.toArray(), forward:d.toArray(), up:[0,1,0] }
  }

  speed(t: number) {
    const values = this.speeds
    for (let i=1; i<values.length; i++) {
      const a = values[i-1], b = values[i]
      if (t<=b[0]) return a[1]+(b[1]-a[1])*(t-a[0])/(b[0]-a[0])
    }
    return values.at(-1)![1]
  }
}

export interface Passage extends RouteDef {
  segments: Curve[]
  length: number
  fit(places: Places, terrain?: Terrain): Passage
}

export type Places = (id: string) => Vec3
export type Plan = (a: Vec3,b: Vec3,find: Places,terrain?: Terrain) => Leg[]
