import type { Chunk } from '../../core/assets.ts'
import type { Vec3 } from '../../core/frames.ts'

export interface Clip {
  start:number
  frames:number
  seconds:number
  stride:number
}

export interface Model {
  bones:{ name:string; parent:number; offset:Vec3 }[]
  clips:Record<string,Clip>
  levels:Chunk[][]
}
