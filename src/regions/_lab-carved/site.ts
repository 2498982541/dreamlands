import type { SiteDef } from '../../core/site.ts'

export const site: SiteDef = {
  id: '_lab-carved', scene: null, owns: {}, anchors: {},
  frame: 'surface', zone: 'ground', origin: [0,0,0], yaw: 0, radius: 30,
  realm: { id: 'carved', inks: [0x82795f,0xdecfa4,0xffefcb], paper: 0xffedc8, shadowFloor: .002 },
  light: {
    name: 'Phosphor', time: { mode: 'fixed', hour: 9 }, sky: true, sun: false,
    direct: 0, ambient: 0x69644e, horizon: 0xa9ef55, hazeDistance: 3500,
  },
  views: [
    { name: 'The northern watch', eye: [0,4,20], target: [0,7.6,0], fov: 44 },
    { name: 'The brow', eye: [9,8.44,11], target: [0,9.33,0], fov: 39 },
  ],
  must: [],
}
