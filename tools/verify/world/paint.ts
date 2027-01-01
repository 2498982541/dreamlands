import { execFileSync } from 'node:child_process'
import type { FrameId, Vec3 } from '../../../src/core/frames.ts'
import { localToFrame, relativeTo } from '../../../src/core/coordinates.ts'
import { site } from '../../../src/regions/sentinels/site.ts'

const reveal = site.views[0]

export const views: Record<string, [Vec3, Vec3, number, number, string, FrameId?]> = {
  celephais: [[167, 74, 2265], [1,.16,-.62], 51, 14.6, 'S2-celephais-impasto'],
  skai: [[-1472, 86, 3120], [.29,-.13,1], 56, 16.2, 'S2-celephais-impasto'],
  wood: [[-1113, 53, 2790], [1,.025,-.2], 48, 11, 'K3-enchanted-wood'],
  desert: [[-3760, 51, 2910], [-.67,-.06,-.48], 55, 14.4, 'R2-ngranek-face'],
  oriab: [[2210, 829, 9910], [-1,.21,-.46], 56, 17.5, 'R2-ngranek-face'],
  brink: [[-19630, 289, 8177], [.52,-.33,-1], 57, 17, 'R1-worlds-edge'],
  inganok: [[-435, 142, -3801], [.91,.14,-.61], 44, 12, 'K1-sentinels'],
  sentinels: [localToFrame(site,reveal.eye), relativeTo(reveal.target,reveal.eye), reveal.fov, 8, 'sentinels-range'],
  leng: [[3200, 551, -5055], [-.61,-.049,1], 44, 13, 'K1-sentinels'],
  kadath: [[2280, 3920, -9630], [.34,.78,-1], 54, 13, 'K2-kadath'],
  night: [[2800, 5160, -11419], [-.081,.012,-1], 56, 8, 'K2-kadath'],
  pnath: [[-843, -2663, 1162], [.32,.23,-1], 55, 9, 'K4-vale-of-pnath','underworld'],
}

// node tools/verify/world/paint.ts <capture directory> [view...]
if (import.meta.main) {
  const [out, ...names] = process.argv.slice(2)
  const pairs = (names.length ? names : Object.keys(views)).flatMap(name => {
    const [eye, dir, fov, hour, , frame = 'surface'] = views[name]
    const page = name==='sentinels' ? 'index.html?shot=sentinels&view=0&w=2560&h=1440' :
      `tools/verify/world/paint.html?position=${eye}&direction=${dir}&frame=${frame}&fov=${fov}&hour=${hour}`
    return [page, `${out}/${name}.png`]
  })
  const stats = `({samples:dreamlands.graph.buffers.colour.samples,programs:dreamlands.graph.renderer.info.programs.length,
    start:performance.now(),error:dreamlands.graph.renderer.getContext().getError()})`
  execFileSync(process.execPath, ['tools/node/shoot.ts', '--size', '2560x1440', '--time', '--eval', stats, ...pairs], { stdio: 'inherit' })
}
