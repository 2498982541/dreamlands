import { Color, MathUtils, type Vector3, type Vector4 } from 'three'
import type { FrameId, Vec3 } from '../core/frames.ts'
import type { createWorld } from '../terrain/index.ts'
import type { openWorld } from '../stream/world.ts'

export function openTerrain(terrain: Awaited<ReturnType<typeof createWorld>>,
  stream: Awaited<ReturnType<typeof openWorld>>, canopy: { value:Vector4 }) {
  const replacements = stream.entries.filter(e => !e.site.id.startsWith('_') && e.site.terrain)
  const a=new Color(), b=new Color()
  const active = new Map<string, () => void>()
  function update(frame: FrameId, eye: Vec3, feet:Vector3) {
    const land = terrain.update(eye, frame, feet)
    // Keep one clock and one sky while local colours come in over the approach.
    if (frame==='surface' && land.zone!=='seabed') {
      const light=land.light
      for (const {site} of stream.entries) {
        if (site.frame!==frame || site.zone!==land.zone || site.id.startsWith('_')) continue
        const [x,y,z]=site.origin
        const d=Math.hypot(eye[0]-x,eye[1]-y,eye[2]-z)
        // The dusk of the wood ends with its roof. Outside the last arch the plain has its own noon.
        const t=site.id==='enchanted-wood' ? canopy.value.y : 1-MathUtils.smoothstep(d,site.radius*.7,site.radius+175)
        if (!t) continue
        for (const key of ['ambient','direct','horizon'] as const)
          light[key]=a.setHex(light[key]).lerp(b.setHex(site.light[key]),t).getHex()
        light.hazeDistance=MathUtils.lerp(light.hazeDistance,site.light.hazeDistance,t)
      }
    }
    const {visible,owners}=terrain.pages
    visible.fill(0)
    for (const { site, stream } of replacements) {
      const owner=owners.indexOf(site.id)
      if (stream.detailed) visible[owner>>5]|=1<<(owner&31)
      const [x,y,z]=site.origin
      const near = frame===site.frame && Math.hypot(feet.x-x,feet.y-y,feet.z-z)<site.radius+160
      const pending = active.get(site.id)
      if (near && !pending) active.set(site.id, terrain.pages.activate(stream).release)
      if (!near && pending) {
        active.delete(site.id)
        pending()
      }
    }
    return land
  }
  return { terrain, update, dispose: terrain.dispose }
}
