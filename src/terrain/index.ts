import type { Ground } from '../core/site.ts'
import type { FrameId, Vec3 } from '../core/frames.ts'

export interface Sample extends Ground {
  normal: Vec3
  nightfall: number
  hasGround: boolean
}

export interface Water {
  level: number
  depth: number
  current: readonly [number, number]
}

export interface Terrain {
  waveTime?: { value: number }
  depth(x:number,z:number): number
  reef(x:number,z:number): boolean
  sample(frame: FrameId, x: number, z: number): Sample
  water(frame: FrameId, x: number, z: number): Water | null
}

export const flat: Terrain = {
  sample: () => ({ height: 0, ground: 'stone', wetness: 0, excluded: false, hasGround: true, normal: [0, 1, 0], nightfall: 0 }),
  depth: () => -Infinity,
  reef: () => false,
  water: () => null,
}
export { createWorld } from './world.ts'
