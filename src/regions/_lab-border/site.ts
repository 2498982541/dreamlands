import type { SiteDef } from '../../core/site.ts'

export const site: SiteDef = {
  id: '_lab-border', scene: null, owns: {}, anchors: {},
  frame: 'surface', zone: 'ground', origin: [0,0,0], yaw: 0, radius: 180,
  realm: { id: 'carved', inks: [0xffebbc,0xf7bd59,0x66c5ba], paper: 0xffedc8, shadowFloor: .012 },
  light: {
    name: 'The dividing coast', time: { mode: 'fixed', hour: 9 }, sky: true, sun: true,
    direct: 0xffdeb5, ambient: 0x9591b8, horizon: 0xb2eb89, hazeDistance: 2200,
  },
  views: [{ name: 'The hyaline gate', eye: [0,12,127], target: [0,28,0], fov: 41 }],
  must: [],
}
