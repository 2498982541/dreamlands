import type { MaterialFactory } from '../render/material.ts'
import type { Resources } from '../render/resources.ts'
import type { BufferGeometry, Group, Matrix4, Texture } from 'three'
import type { Climate, Look, Matters } from '../render/matter.ts'
import type { Placement } from './coordinates.ts'
import type { EventBus } from './events.ts'
import type { FrameId, Vec3 } from './frames.ts'

export type RealmId = 'carved' | 'impasto' | 'sublime'
export interface RealmStyle {
  id: RealmId
  inks: readonly [number, number] | readonly [number, number, number] // sRGB hex
  paper: number
  shadowFloor: number // linear
}

export interface LightProfile {
  name: string
  sky: boolean
  sun: boolean
  ambient: number
  direct: number
  horizon: number
  hazeDistance: number // metres to 1/e transmittance
  time: { mode: 'clock' } | { mode: 'fixed'; hour: number }
}

// All site data except origin and yaw is in local metres.
export interface PatchInfo {
  bounds: readonly [minX: number, minZ: number, maxX: number, maxZ: number]
  priority: number // compose low to high, ties in ascending site id
  feather: number // smoothstep from the edge inwards
}
export interface Ground {
  height: number
  ground: string
  wetness: number
  excluded: boolean // use BVH collision here
}
export interface TerrainPatch extends PatchInfo {
  sample(x: number, z: number, baseHeight: number): Ground
}

export interface View {
  name: string
  eye: Vec3
  target: Vec3
  fov: number // vertical degrees
  reveal?: { target: string; minShare: number; hours?: readonly [number,number]; veil?: boolean } // visible fraction of all screen pixels
}

export type Fact = { text: string } & (
  | { evidence: 'geometry'; name: string }
  | { evidence: 'count'; names: readonly string[]; count: number }
  | { evidence: 'absence'; name: string }
  | { evidence: 'sequence'; events: readonly string[] }
  | { evidence: 'sound'; name: string }
  | { evidence: 'view'; view: string }
)

export interface SiteDef extends Placement {
  id: string
  scene: number | null
  anchors: Readonly<Record<string, SiteAnchor>>
  owns: Readonly<Record<string, string>> // location id → anchor
  frame: FrameId
  zone: string
  radius: number
  realm: RealmStyle
  light: LightProfile
  matter?: Matters // surface name or its beginning, then one material or one per ink
  climate?: Partial<Climate> // each 0..1
  look?: Look
  terrain?: TerrainPatch
  views: readonly View[]
  must: readonly Fact[]
}

export interface SiteAnchor {
  position: Vec3
  landmark?: string // named node whose pivot is at this anchor
}

export interface Surface {
  name: string
  geometry: BufferGeometry
  coarse?: readonly BufferGeometry[] // the next three levels where simplifying would keep too much
  position: Vec3
  ink: number
  tone: number
}

export interface BakeContext {
  site: SiteDef
  mesh(surface: Surface, options?: { repeated: true; cellSize?: number; authored?: true }): void
  place(name: string, transforms: readonly Matrix4[]): void
  silhouette(surface: Surface): void
  collider(name: string, geometry: BufferGeometry): void // already in site space
  texture(name: string, width: number, height: number, rgba: Uint8Array): void
}
export type Bake = (ctx: BakeContext) => Promise<void>

// Loader owns the root and all baked resources. Attach owns its additions and subscriptions.
export interface SiteRuntime {
  site: SiteDef
  root: Group
  use(name: string, factory: MaterialFactory): Promise<Group>
  anchors: Readonly<Record<string, SiteAnchor>>
  textures: ReadonlyMap<string, Texture>
  gpu: Resources
  events: EventBus
}
export type Attach = (rt: SiteRuntime) => (() => void) | Promise<() => void>
