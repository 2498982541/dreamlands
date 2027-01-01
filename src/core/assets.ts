import type { FrameId, Vec3 } from './frames.ts'
import type { Placement } from './coordinates.ts'
import type { PatchInfo, SiteAnchor } from './site.ts'

export type Bounds = { min: Vec3; max: Vec3 }
export type Lod = 0 | 1 | 2 | 3
export const unitLimit = 1_000_000
export const uploadLimit = 2_000_000

interface Unit {
  name: string
  path: string // relative to the site manifest
  bytes: number // decoded, including indices
}
export interface Chunk extends Unit {
  layers?: number[]
  vertices: number
  triangles: number
  offset: Vec3 // int16 origin relative to mesh pivot
  bounds: Bounds // decoded, relative to mesh pivot
}
// Column-major matrices followed by interleaved ink offsets and tone scales.
export const instanceBytes = 18 * 4
export interface Cell extends Unit {
  count: number
  bounds: Bounds // relative to mesh pivot
}
export interface BakedMesh {
  authored?: true
  cells?: Cell[]
  name: string
  position: Vec3
  lods: Record<Lod, Chunk[]>
}
export interface TextureTile extends Unit {
  x: number
  y: number
  width: number
  height: number
}
export interface AssetManifest extends Placement {
  id: string
  key: string
  frame: FrameId
  zone: string
  bounds: Bounds // site local
  meshes: BakedMesh[]
  silhouette: { position: Vec3; chunks: Chunk[] }
  textures: TextureTile[]
  colliders: Unit[] // float32 XYZ triangle soup, site local
  anchors: Record<string, SiteAnchor>
  patch: PatchInfo | null // sample function lives in site.ts
  dependencies: string[]
}
