import type { SiteDef } from '../../core/site.ts'

export const site: SiteDef = {
  id: '_fixture-city', scene: null, owns: {}, anchors: {}, must: [],
  frame: 'surface', zone: 'ground', origin: [0,0,0], yaw: 0, radius: 440,
  realm: { id: 'impasto', inks: [0xc4471f,0xffdca1,0x26758a], paper: 0xfff3cc, shadowFloor: .1 },
  light: {
    name: 'afternoon', time: { mode: 'fixed', hour: 15 }, sky: true, sun: true,
    direct: 0xffe5bc, ambient: 0x759bd2, horizon: 0x9fc5de, hazeDistance: 18000,
  },
  views: [{ name: 'rooftops', eye: [80,430,620], target: [0,0,32], fov: 42 }],
}
