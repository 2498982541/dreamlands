import type { SiteDef } from '../../core/site.ts'

export const site: SiteDef = {
  id: '_fixture-wood', scene: null, owns: {}, anchors: {}, must: [],
  frame: 'surface', zone: 'ground', origin: [0,0,0], yaw: 0, radius: 510,
  realm: { id: 'carved', inks: [0x297b67,0x90a450,0x0f4546], paper: 0x091c21, shadowFloor: .09 },
  light: {
    name: 'morning', time: { mode: 'fixed', hour: 9 }, sky: true, sun: true,
    direct: 0xffdfb1, ambient: 0x779aca, horizon: 0x9eb9bf, hazeDistance: 12000,
  },
  views: [{ name: 'canopy', eye: [50,445,680], target: [0,0,16], fov: 46 }],
}
