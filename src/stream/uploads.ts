import { unitLimit, uploadLimit } from '../core/assets.ts'

interface Job { bytes: number; signal?: AbortSignal; run(): void }
export type Memory = { geometry: number; textures: number; targets: number }

export class UploadQueue {
  private pending: Job[] = []
  private urgent: Job[] = []
  private turns: (() => void)[] = []
  private firsts: (() => void)[] = []
  private begun = false
  private retired: {dispose():void}[]=[]
  private live: Memory = { geometry: 0, textures: 0, targets: 0 }
  pendingBytes = 0
  controlled = false
  peak = 0
  peakTargets = 0

  get pendingCount() { return this.urgent.length+this.pending.length }
  get retiring() { return this.retired.length>0 }
  get memory() { return { ...this.live } }

  reserve(kind: keyof Memory, bytes: number) {
    this.live[kind] += bytes
    const { geometry, textures, targets } = this.live
    this.peak = Math.max(this.peak, geometry + textures + targets)
    this.peakTargets = Math.max(this.peakTargets, targets)
    return () => { this.live[kind] -= bytes }
  }

  schedule(bytes: number, run: () => void, signal?:AbortSignal, priority = false) {
    if (this.controlled && bytes > unitLimit) throw new Error('Upload exceeds one unit')
    const { promise, resolve } = Promise.withResolvers<void>()
    this.pendingBytes += bytes
    const job = { bytes, signal, run() { if (!signal?.aborted) run(); resolve() } }
    ;(priority ? this.urgent : this.pending).push(job)
    return promise
  }

  // Removing a district invalidates thousands of vertex bindings. Detach
  // its objects immediately, and release the bindings between presentations.
  retire(resource:{dispose():void}) {
    if (this.controlled) this.retired.push(resource)
    else resource.dispose()
  }

  collect(deadline=Infinity) {
    while(this.retired.length && performance.now()<deadline) this.retired.pop()!.dispose()
  }

  // Building a horse takes the processor ten milliseconds, the first draw of a program sometimes
  // more. Each waits for a frame of its own.
  turn(run?: () => void) {
    return new Promise<void>(done => { this.turns.push(() => { run?.(); done() }) })
  }

  // One a frame too, but before anything is drawn. Who only drains, as a stopped page does, gets them there.
  first(run: () => void) {
    return new Promise<void>(done => { this.firsts.push(() => { run(); done() }) })
  }

  begin() {
    this.begun = true
    this.firsts.shift()?.()
  }

  drain() {
    let bytes = 0, count = 0
    if (!this.begun) this.begin()
    this.begun = false
    for (const run of this.turns.splice(0,this.controlled ? 1 : Infinity)) run()
    const finish = (job: Job) => {
      job.run()
      this.pendingBytes -= job.bytes
      if (!job.signal?.aborted) bytes += job.bytes
    }
    // Turf and trees renew their few rows in every frame of a walk. They have no
    // share in the time below, or a town beside the road would never arrive.
    for (const job of this.urgent.splice(0)) finish(job)
    // A hundred tiny cell buffers fit the byte budget but stall a frame.
    const deadline=performance.now()+1.15
    const limit = this.controlled ? uploadLimit : Infinity
    while (this.pending.length && (this.pending[0].signal?.aborted || bytes + this.pending[0].bytes <= limit)) {
      const job = this.pending.shift()!
      finish(job)
      if (job.signal?.aborted) continue
      // Mere permission to read a file costs nothing and is no transfer.
      if (job.bytes) count++
      if (this.controlled && (count>=16 || performance.now()>=deadline)) break
    }
    this.collect(deadline+.4)
    return bytes
  }
}
