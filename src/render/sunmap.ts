import type { BufferGeometry } from 'three'
import type { SiteRuntime } from '../core/site.ts'

// Older sites still supply proxy solids. The cascades use their real meshes.
export async function castShadows(_runtime: SiteRuntime, _solids: BufferGeometry[]) {
  return () => {}
}
