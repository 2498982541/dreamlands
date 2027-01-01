import { Vector3 } from 'three'
import type { FrameId, Vec3 } from '../core/frames.ts'
import type { Settings } from '../core/save.ts'
import { Controls, dt, type Simulation, type TravelSave } from './simulation.ts'

type Command = Pick<Controls,'forward'|'right'|'rise'|'yaw'|'pitch'|'act'|'depart'|'harbour'|'sprint'|'wake'>

export interface Recording {
  version: 1
  seed: string
  settings: Settings
  start: { frame: FrameId; position: Vec3; hours: number; travel: TravelSave }
  samples: { seconds: number; frame: FrameId; position: Vec3; free: boolean; input: Command }[]
}

// Start from a stationary spawn. Samples are captured before each fixed step.
// Recording input keeps route pinning, camera dynamics and collision in the probe.
export class Recorder {
  path: Recording
  constructor(sim: Simulation,hours: number,seed: string) {
    this.path = {
      version:1,seed,settings:structuredClone(sim.settings),
      start:{ frame:sim.frame,position:sim.position.toArray(),hours,travel:sim.snapshot() },samples:[],
    }
  }
  record(sim: Simulation,c: Controls) {
    if (sim.authority==='waiting') return
    this.path.samples.push({
      seconds:this.path.samples.length*dt,frame:sim.frame,position:sim.position.toArray(),
      free:sim.settings.travel.free,input:{ ...c },
    })
  }
}

export class Player {
  path: Recording
  private tick = 0
  waiting = false
  waitMs = 0
  waitSteps = 0
  private since = 0
  private idle = new Controls()
  private input = new Controls()
  private expected = new Vector3()

  constructor(path: Recording) {
    if (path.version!==1) throw new Error('Unknown path version')
    this.path = path
  }

  start(sim: Simulation) {
    const { settings,start } = this.path
    this.tick = this.waitMs = this.waitSteps = 0
    this.waiting = false
    sim.frame = start.frame
    sim.position.set(...start.position)
    sim.settings = structuredClone(settings)
    sim.restore(start.travel)
  }

  get done() { return this.tick===this.path.samples.length }

  next(sim: Simulation) {
    const sample = this.path.samples[this.tick]
    if (sim.frame!==sample.frame || this.expected.set(...sample.position).distanceToSquared(sim.position)>.0001)
      throw new Error('Benchmark diverged at '+sample.seconds+' s')
    sim.settings.travel.free = sample.free
    if (sample.input.depart && !sim.journey) sim.depart()
    const j = sim.journey
    if (j && !j.active && !sim.activate(j)) {
      if (!this.waiting) this.since = performance.now()
      this.waiting = true
      this.waitSteps++
      return this.idle
    }
    if (this.waiting) {
      this.waitMs += performance.now()-this.since
      this.waiting = false
    }
    this.tick++
    return Object.assign(this.input,sample.input)
  }
}
