export type Vec3 = readonly [number, number, number]
export type FrameId = 'surface' | 'underworld' | 'threshold' | 'moon' | 'void' | 'sunset'
export interface Pose {
  position: Vec3
  forward: Vec3
  up: Vec3
}
export interface FrameDef {
  origin: Vec3
  up: Vec3
  gravity: number // m/s² along -up
  bounds: readonly [number, number]
  zones: Record<string, readonly [number, number]>
}

function frame(min: number, max: number, gravity = 9.81): FrameDef {
  return { origin: [0, 0, 0], up: [0, 1, 0], gravity, bounds: [min, max], zones: { ground: [min, max] } }
}

export const frames: Record<FrameId, FrameDef> = {
  surface: {
    ...frame(-4000, 16000),
    zones: { seabed: [-4000, 0], ground: [0, 3000], clouds: [3000, 16000] },
  },
  underworld: frame(-8000, 5000),
  threshold: frame(-1000, 1000),
  moon: frame(-2000, 8000, 1.62),
  void: { ...frame(-60000, 60000, 0), zones: { space: [-60000, 60000] } },
  sunset: frame(-2000, 8000),
}
