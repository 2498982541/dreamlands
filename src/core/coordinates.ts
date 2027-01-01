import type { Vec3 } from './frames.ts'

export const mapped = { surface: [32000, 23008], underworld: [10320, 7320] } as const
export const field = { width: 5120, height: 3584, step: 8, minX: -20480, minZ: -14336 }

export function mapToFrame(map: keyof typeof mapped, u: number, v: number, y = 0): Vec3 {
  const [w, h] = mapped[map]
  return [(u - 0.5) * w, y, (v - 0.5) * h]
}

export function frameToMap(map: keyof typeof mapped, [x, , z]: Vec3) {
  const [w, h] = mapped[map]
  return [x / w + 0.5, z / h + 0.5] as const
}

// Texel (0,0) is centred at (-20476,-14332). Use clamp-to-edge sampling.
export function fieldUV(x: number, z: number) {
  return [(x - field.minX) / (field.step * field.width), (z - field.minZ) / (field.step * field.height)] as const
}

export interface Placement { origin: Vec3; yaw: number } // radians about +Y

export function localToFrame({ origin, yaw }: Placement, [x, y, z]: Vec3): Vec3 {
  const c = Math.cos(yaw), s = Math.sin(yaw)
  return [origin[0] + x*c + z*s, origin[1] + y, origin[2] - x*s + z*c]
}

export function relativeTo(point: Vec3, camera: Vec3): Vec3 {
  return [point[0] - camera[0], point[1] - camera[1], point[2] - camera[2]]
}

export function frameToLocal({ origin, yaw }: Placement, point: Vec3): Vec3 {
  return localToFrame({ origin: [0, 0, 0], yaw: -yaw }, relativeTo(point, origin))
}

export function periodicOrigin(point: Vec3, coarsestPeriod: number): Vec3 {
  const mod = (x: number) => x - Math.floor(x / coarsestPeriod) * coarsestPeriod
  return [mod(point[0]), mod(point[1]), mod(point[2])]
}
